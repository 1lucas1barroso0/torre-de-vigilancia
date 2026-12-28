import { readEdgeSources, settleEdges } from './roll-edges.mjs';
import { edgeFields, edgeResult, showEdges } from './roll-edge-view.mjs';
import { difficulties, resolveCheck, tension } from './check-resolution.mjs';
import { esc } from './ui.mjs';
import { catalogPath, manualLink, rulePath } from './jlu-reference.mjs';

export function tensionOptions(tier,base) {
  return '<option value="">Tensão definida pelo Editor</option>'+difficulties.map((label,i) =>
    '<option value="'+tension(tier,i,base)+'">'+label+' · '+tension(tier,i,base)+(i===4&&tier!=='S'?'+':'')+'</option>').join('');
}

export function tableConsult() {
  return '<section id="resolver-na-mesa" class="panel manual-chapter"><h2>Resolver um caso</h2><form id="table-consult">'+
    '<div class="form-grid two"><label class="field">O que aconteceu?<select name="type">'+
    '<option value="test">Teste contra Tensão</option><option value="attack">Ataque contra Defesa, Bloqueio ou Esquiva</option>'+
    '<option value="opposed">Teste Oposto</option><option value="actions">Ações fora de combate</option>'+
    '<option value="scent">Investigação por olfato</option><option value="health">Dano, Condições e Status</option>'+
    '<option value="edges">Vantagens e Desvantagens</option></select></label>'+
    '<label class="field" data-consult-input>Total obtido<input type="number" name="total" value="14" required></label>'+
    '<label class="field" data-consult-input data-consult-target><span>Tensão</span><input type="number" name="target" value="17" required></label>'+
    '<label class="field" data-consult-input>Dado que valeu (opcional)<input type="number" name="face" min="1" max="20"></label></div>'+
    '<label class="checkbox" data-consult-fixed hidden><input type="checkbox" name="fixed"> Ataque Total · 3 Ações, 20 fixo</label>'+
    '<div data-consult-edges hidden><label class="field">Rolagem<select name="edgeDie" disabled>'+
    '<option value="d20">Teste com d20</option><option value="fixed">Teste com 20 fixo</option>'+
    '<option value="d6">Dano com d6</option><option value="d8">Dano com d8</option><option value="d12">Dano com d12</option></select></label>'+
    edgeFields('consult','Fontes desta rolagem',false)+'</div>'+
    '<button type="submit" class="btn primary">Resolver</button><div class="rule-hint" data-consult-result role="status"></div></form></section>';
}

export function updateConsult(form) {
  const kind = form.elements.type.value;
  for (const field of form.querySelectorAll('[data-consult-input]')) {
    field.hidden = !['test','attack','opposed'].includes(kind) || field.firstElementChild?.name==='face' && kind==='opposed';
    field.querySelector('input').disabled = field.hidden;
  }
  form.querySelector('[data-consult-target] span').textContent = kind==='attack' ? 'Defesa final' : kind==='opposed' ? 'Total do outro lado' : 'Tensão';
  const fixed = form.querySelector('[data-consult-fixed]');
  fixed.hidden = kind!=='attack';
  fixed.querySelector('input').disabled = fixed.hidden;
  form.elements.face.disabled = kind==='opposed' || kind==='attack' && form.elements.fixed.checked || !['test','attack','opposed'].includes(kind);
  const edgeFields=form.querySelector('[data-consult-edges]');
  edgeFields.hidden=kind!=='edges';
  for (const input of edgeFields.querySelectorAll('select,textarea')) input.disabled=edgeFields.hidden;
  if (kind==='edges') updateConsultEdges(form);
}

function consultEdges(data) {
  const die=data.get('edgeDie');
  return [settleEdges(readEdgeSources(data,'consult'),{fixed:die==='fixed'}),die==='fixed'?'d20':die];
}

export function updateConsultEdges(form) {
  if (form.elements.type.value==='edges') showEdges(form,'consult',...consultEdges(new FormData(form)));
}

export function consultResult(data) {
  const reference = (...entries) => '<p class="context-rules">'+entries.map(title=>manualLink(rulePath(title),title)).join('')+'</p>';
  const kind = data.get('type');
  if (kind==='edges') return edgeResult(...consultEdges(data))+reference('Vantagem e Desvantagem');
  if (kind==='actions') return '<p>Três Ações por Turno organizam Combate e Resgate. Uma investigação livre avança pela conversa. Quando houver risco, o Editor escolhe o Atributo e a Tensão. Ativações com custo próprio continuam exigindo o custo indicado. O Editor pode usar Turnos quando a investigação exigir controle de tempo.</p>'+
    reference('Iniciativa, Turno e Rodada','Ações livres e Reações','Ações Heroicas');
  if (kind==='scent') return '<p>Se farejar resolve com segurança, o Editor entrega a informação. Num Teste de Mente pelo cheiro, Olfato Especial custa 1 DET e dá +2 por Grau. Lupa na Mão dá Vantagem para buscar pistas ou seguir rastros. Em rastreamento, Faro Rastreador pode dar outra Vantagem.</p>'+
    '<p>Análise Bioquímica é de Hiperosmia. Por 1 Ação e 1 DET, identifica a composição de algo Próximo. Se detectar mentira pelo suor, favorece a próxima interação social com aquele alvo. O Editor decide se a informação resolve a investigação ou se ainda há algo a testar.</p>'+
    '<p class="context-rules">'+manualLink(catalogPath('powers','hiperosmia'),'Hiperosmia · p. 150')+
    manualLink(catalogPath('powers','olfato-especial'),'Olfato Especial · pp. 136–137')+
    manualLink(catalogPath('knowledge','investigacao'),'Investigação · p. 186')+'</p>';
  if (kind==='health') return '<p>Desconte a RD que vale para a fonte. Num ataque que causou Dano, pague o restante com DET ou absorva tudo marcando a próxima Condição. Ao zerar DET, marque a Condição e aplique Vulnerável. Aplique Status conforme o gatilho e a duração do efeito. O Editor escolhe consequências narrativas.</p>'+
    reference('Dano e RD','Escolher uma Condição','Acúmulo de Status');
  const attack=kind==='attack', opposed=kind==='opposed', fixed=data.has('fixed');
  const total=Number(data.get('total')), target=Number(data.get('target'));
  const face=fixed ? 20 : Number(data.get('face')) || undefined;
  const result=resolveCheck({total,target,face,fixed,attack,opposed});
  const gap=target-total;
  const explanation = opposed ? 'Compare os totais. Quase! exige Tensão.' : attack ?
    (gap>0 ? 'O ataque erra por '+gap+'. Até um 20 precisa alcançar a Defesa final. ' : '')+
    'Bloqueio usa Resistência contra golpes físicos. Esquiva usa Agilidade. O defensor precisa de uma Reação e de 1 Ação. O livro trata Quase! contra Tensão e não esclarece seu uso contra Defesa.' :
    result.naturalOne ? 'O 1 natural causa Corte Editorial. O livro não define como calcular a atenuação causada pelo 1 natural. O Editor decide se admite o gasto e quanto custa.' :
    result.almost ? 'Quase! custa '+result.almost+' DET para '+(result.mitigates?'reduzir o Corte Editorial a Fracasso.':'alcançar a Tensão e conseguir Sucesso.') : '';
  return '<p><strong>'+esc(attack&&gap>0 ? 'Ataque errou' : result.outcome)+'</strong> · '+esc(total+' contra '+target)+
    (explanation?'</p><p>'+esc(explanation):'')+'</p>'+
    (attack?reference('Atacar','Bloquear e Esquivar','Quase! e Corte Editorial'):opposed?reference('Teste Oposto'):reference('Quase! e Corte Editorial'));
}
