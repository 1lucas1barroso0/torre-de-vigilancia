import { powerById } from './entropy-data.mjs';
import { knowledgeRules, traitRules, equipmentRules, powerEffects } from './manual-catalog.mjs';
import { powerFacts } from './manual-power-facts.mjs';
import { choicePowers, referenceForPower, choicesForPower, additionalTrainingOptions } from './rule-options.mjs';
import { manualRules } from './manual-rules.mjs';

// Ordem das habilidades em entropy-data. Cada linha começa pela limitação.
export const guides = {
  'anti-heroi': [
    'Em Resgate, os Poderes custam mais 2 DET.',
    'Uma vez por Edição, localize alguém ou um artefato, ou descubra um evento iminente. Role 1d20. Com 5 ou menos, deve um favor.',
    'Uma vez por Rodada, após acertar, gaste 1 Ação e 2 DET para somar duas vezes seu Tier ao Dano.',
    'Uma vez por Edição, ao agir de forma moralmente duvidosa, use um Ponto de Edição do Editor como Ponto de Roteiro.',
    'Uma vez por Cena, aja sozinho por impulso para ter Vantagem nos Testes da próxima Rodada.'],
  'avatar-escolhido': [
    'No início da Edição, role 1d20. Com 7 ou menos, cumpra a missão da entidade ou perca os Poderes pelo restante da Edição. Pode pedir ajuda, sem delegar.',
    'Uma vez por Edição, ganhe 1 Ponto de Roteiro ao cumprir a missão ou tirar 8 ou mais na Vontade Superior.',
    'Guarde o resultado de 1d20 no início da Edição. Substitua uma rolagem de qualquer participante por ele nessa Edição.',
    'Uma vez por Cena, exiba o símbolo para impor respeito ou medo e ganhar Vantagem em Espírito ao persuadir, manipular ou intimidar.',
    'Uma vez por Edição, pague 5 DET para elevar um Poder em 1 Grau pela Cena. Ao final, marque uma Condição.'],
  'campeao-do-amanha': [
    'Quebrar o código zera sua Determinação. Dar o Exemplo exige evitar força excessiva e oferecer rendição ao Vilão Ferido. A César o que é de César exige cumprir leis e ordens legais. Proteção prioriza salvar inocentes.',
    'Uma vez por Rodada, pague 3 DET. Aliados que veem ou ouvem você somam seu Tier à próxima rolagem.',
    'Uma vez por Cena, alcance um aliado ou civil e sofra o Dano por ele. Marque uma Condição independentemente do valor.',
    'Em Resgate, a primeira Ação não custa DET, mesmo se houver custo mínimo.',
    'Uma vez por Cena, pague 4 DET para sucesso automático ao revelar a verdade, o invisível ou a corrupção.'],
  'cavaleiro-das-trevas': [
    'Só Tecnologia e Treinamento Marcial podem ultrapassar Grau 1.',
    'Uma vez por Cena, sem observadores nem impedimentos, desapareça e surja numa Zona adjacente.',
    'Receba 1 Grau em um Treinamento Marcial.',
    'Uma vez por Cena, pague 3 DET por um item que resolva um problema narrativo.',
    'Uma vez por Edição, prepare-se e ganhe 1 Ponto de Roteiro.'],
  detetive: [
    'Uma vez por Edição, quando o caso voltar a assombrar você, tenha Desvantagem em todas as rolagens sociais até a Cena acabar.',
    'Na cena do crime, pague 3 DET por uma resposta honesta do Editor. Escolha uma pergunta.\n• O que ocorreu há pouco?\n• Que detalhe passou despercebido?\n• Quantas pessoas participaram?\n• Para onde segue o rastro?',
    'Pague 2 DET para um capanga revelar tudo o que sabe.',
    'Uma vez por Edição, detecte mentiras até o fim da Cena.',
    'Uma vez por Edição, revele um detalhe, conecte pistas ou apresente uma teoria pelo caderno. Ganhe 1 Ponto de Roteiro.'],
  'emissario-da-paz': [
    'Só ataque quem já agiu com agressividade na Cena. Ofereça rendição ao Vilão com uma única caixa restante. Se violar o código, perca toda a DET até o fim da Cena.',
    'Uma vez por Cena, 1 Ação e 3 DET. Por uma Rodada, divida o Dano físico ou energético dos aliados conscientes da Zona igualmente entre os heróis conscientes nela.',
    'Uma vez por Cena, 1 Ação e 2 DET. Dispute Espírito com inimigos Próximos. Quem perder fica Abalado e sem Poderes que custam DET por uma Rodada.',
    'Receba 1 Grau em Artes Marciais ou Armas Brancas.',
    'Uma vez por Edição em Resgate, 1 Ação e 4 DET. Traga socorro e por duas Rodadas use Espírito em vez de Mente ou Precisão para multidões, dispositivos e contenção ambiental.'],
  enfurecido: [
    'Só ajude civis depois de neutralizar a ameaça.',
    'Escolha um inimigo em Combate. Ambos têm Vantagem em Ataque e Dano um contra o outro até o fim da Cena.',
    'Uma vez por Cena, pague 2 DET para romper uma barreira.',
    'Uma vez por Cena, ao ficar Ferido, some Tier + 2 em Ataque e Dano até limpar a Condição ou terminar a Cena.',
    'Uma vez por Edição, diante de um desafio extremo, explique por que pode usar toda a força. Aumente o Dado de Dano em um passo pela Cena.'],
  genio: [
    'Subtraia Mente da Iniciativa. Já incluído na ficha.',
    'Uma vez por Cena, gaste 1 Ação para mover um aliado do mesmo Local em até uma Zona.',
    'Entenda o funcionamento básico de dispositivos. Com tempo, conserte mecanismos terrestres.',
    'Receba 1 Grau em um Poder de Tecnologia.',
    'Uma vez por Edição, dê uma explicação científica longa sobre uma descoberta incomum e ganhe 1 Ponto de Roteiro.'],
  'herdeiro-do-manto': [
    'Uma vez por Edição, marque uma Condição quando compararem você a quem usava o manto.',
    'Uma vez por Cena, contra quem conheceu seu antecessor, tenha Vantagem na próxima rolagem contra o alvo. Ele tem Desvantagem na próxima contra você.',
    'Uma vez por Edição em Resgate, proclame o nome herdado e ganhe 1 Ponto de Roteiro.',
    'Escolha uma habilidade de outro Arquétipo para usar uma vez por Edição.',
    'Uma vez por Cena, pague 4 DET para deixar alguém Assustado até o fim do próximo Turno dele.'],
  nobre: [
    'No início da Edição, role 1d20. Com 5 ou menos, resolva uma crise do reino nos bastidores, podendo perder Cenas.',
    'Receba Afiliação ao reino. Pague 2 DET por Vantagem social ao invocar sua posição. Uma vez por Edição, peça um item comum ou veículo civil ao palácio.',
    'Uma vez por Edição, proclame a linhagem ou soberania do reino e ganhe 1 Ponto de Roteiro.',
    'Defina o artefato e escolha Aerocinese, Criocinese, Eletrocinese, Hidrocinese, Pirocinese, Voo, Manipulação de Sombras ou Teletransporte. Começa no Grau 1 e cresce com o Tier até 3.',
    'Imunidade diplomática em contextos sociais e formais. Uma vez por Edição em Resgate, 1 Ação e 3 DET para a guarda reduzir o Relógio em um segmento.'],
  novato: [
    'Na primeira Rodada de Combate ou Resgate, suas habilidades custam 2 DET a mais.',
    'Uma vez por Edição, refaça um Teste com Corte Editorial.',
    'Uma vez por Cena, após falhar, pague 2 DET para ter Vantagem no próximo Teste.',
    'Na primeira Rodada de Combate, tenha Vantagem no Ataque e some o Tier à Iniciativa.',
    'Uma vez por Edição, explique o absurdo de uma situação corriqueira para heróis e ganhe 1 Ponto de Roteiro.'],
  performista: [
    'Sem público para testemunhar seus feitos, acrescente 2 DET aos custos de habilidades e Poderes.',
    'Uma vez por Edição, faça uma entrada espetacular. Você e seus aliados somam seu Tier + 1 à Iniciativa.',
    'Uma vez por Cena, 1 Ação e 2 DET. Oponha Espírito à Mente do alvo. Se vencer, deixe-o Atordoado ou Confuso por uma Rodada.',
    'Uma vez por Cena de Resgate, 1 Ação e 3 DET. Oriente civis com uma apresentação e reduza a Tensão pelo resultado do Dado de Dano.',
    'Uma vez por Edição, descreva uma façanha teatral que salvou um aliado ou prejudicou um inimigo. Ganhe 1 Ponto de Roteiro.'],
  revolucionario: [
    'Escreva suas diretrizes. Descumpri-las zera a DET até o fim da Cena.',
    'Uma vez por Edição, subverta o sistema e ganhe 1 Ponto de Roteiro.',
    'Uma vez por Cena, gaste 3 DET e discurse. Todos os aliados têm Vantagem na próxima rolagem.',
    'Marque uma Condição para ter Vantagem em um Atributo escolhido até o fim da Cena.',
    'Em Resgate, tente converter quem salvou. Teste Espírito contra a Tensão do Editor. Em sucesso, recupere o Dado de Dano em DET.'],
  'soldado-da-causa': [
    'Uma vez por Edição, o Editor pode tirar você da Cena durante uma Rodada.',
    'Receba o Traço Afiliação.',
    'Uma vez por Edição, recite o juramento da organização e ganhe 1 Ponto de Roteiro.',
    'Uma vez por Edição, some seu Tier à Iniciativa de um aliado visível. Em Resgate, tenha Vantagem para organizar e controlar multidões.',
    'Ao se recuperar, use o valor máximo de um dos Dados de Dano.'],
  viajante: [
    '−2 nos Testes sociais com quem desconhece a realidade de onde você veio.',
    'Receba Investigação e Vantagem em Mente para procurar ou perceber.',
    'Uma vez por Edição, conte uma história ou costume de seu povo e ganhe 1 Ponto de Roteiro.',
    'Uma vez por Edição, limpe imediatamente a última caixa de Condição quando a marcar.',
    'Declare sua técnica e pague 3 DET para somar Tier + 1 a um Atributo pela Cena.'],
};
export function skillText(spec, name) {
  const index = spec?.skills.indexOf(name) ?? -1;
  return index < 0 ? '' : guides[spec.id]?.[index + 1] || 'Confira o efeito em ' + spec.source + ', p. ' + spec.page + '.';
}
export const rules = { knowledge: knowledgeRules, traits: traitRules, equipment: equipmentRules };
export function resourceText(type, name) {
  const rule = rules[type]?.[name];
  return Array.isArray(rule) ? rule[1] + ' (p. ' + rule[0] + ')' : '';
}
export function identityText(identity) {
  return manualRules.flatMap(group => group[2]).find(row => row[0] === 'Identidade ' + identity)?.[2] || '';
}
guides.experimento = [
  'No início da Cena, role 1d20. Com 1 a 3, um Poder falha. Com 20, o Editor concede outro. O efeito dura a Cena.',
  'Combine um aliado também experimentado com o Editor. Uma vez por Edição, ele pode ajudar até o fim da Cena.',
  'Uma vez por Edição, marque duas Condições para elevar um Poder em 1 Grau pela Cena.',
  'Vantagem em Mente para ciência. Escolha Ciências Biológicas, Medicina ou Tecnologia.'];

const extra = {
  'Pugilista': 'Some o Grau a Potência e novamente ao Dano desarmado. Valores já incluídos.',
  'Artista Marcial': 'Some o Grau ao Espírito e ao Ataque desarmado. Valores já incluídos.',
  'Lutador Acrobata': 'Some o Grau à Defesa. Valor já incluído.',
  'Golpe Preciso': '1 DET. Role o Dado de Dano e some o resultado ao próximo Teste de Ataque desarmado, antes de comparar com a Defesa.',
  'Guarda Alta': '1 DET. Some Grau + 1 ao próximo Bloqueio.',
  'Jab-Direto': 'Nos ataques desarmados, a penalidade por ataque anterior passa a −4.',
  'Faro Rastreador': 'Com o cheiro do alvo, siga rastros de dias por longas distâncias. Vantagem em Investigação ou Sobrevivência para seguir ou localizar esse alvo.',
  'Análise Química': 'Identifique componentes pelo cheiro.',
  'Memória Olfativa': 'Memorize um cheiro e reconheça depois o lugar e o contexto do primeiro encontro.',
  'Percepção Empática': 'Sinta emoções intensas e ganhe Vantagem para acalmar, intimidar ou perceber intenções.',
};
export function learned(sheet, item, stats) {
  const slots = item.choices ?? [];
  const selected = item.key === 'treinamento-adicional' ? additionalTrainingOptions(sheet) : choicesForPower(item.key, item.grade);
  const refs = choicePowers.includes(item.key) || item.key === 'treinamento-adicional'
    ? slots.flatMap(slot => {
      const c = selected.find(entry => entry.id === slot.key);
      return c ? [[c.rank,c.page,c.name,slot.detail]] : [];
    }) : referenceForPower(item.key).filter(([rank]) => rank <= item.grade);
  const lines = [];
  if (item.key === 'olfato-especial') lines.push(['Ativar o olfato · 1 DET', 'Mente pelo olfato +'+(stats.attrs.Mente+2*item.grade)+' (já inclui +2 por Grau).']);
  for (const [rank,page,name,note] of refs) {
    const title = name.replace(/\s*\(.*\)$/,'');
    const basic = !powerById[item.key]?.expansion;
    const facts = basic ? powerFacts[page]?.[name] ?? [] : [];
    const effect = (basic && powerEffects[page]?.[name]) ||
      ([74,137].includes(page) && extra[title]);
    const hint = name === 'Tudo Pode Ser Cortado' ? 'Envolto causa 2 de Dano por Rodada.' :
      title === 'Golpe Preciso' ? 'Bônus no teste +' + stats.die + '.' : '';
    lines.push([[name, rank && 'Grau '+rank,'p. '+page].filter(Boolean).join(' · '),
      [...facts,effect || (!item.note && !note ? 'Confira o efeito no livro e registre em Detalhes.' : ''),hint,note].filter(Boolean).join(' · ')]);
  }
  if (!lines.length && !item.note && powerById[item.key]) lines.push(['Consulte o poder','Confira a p. '+powerById[item.key].page+' e registre o efeito em Detalhes.']);
  return lines;
}
export const quick = manualRules.flatMap(group=>group[2]).filter(([name]) =>
  ['Ações livres e Reações','Atacar','Múltiplos Ataques','Escolher uma Condição','Recuperar-se','Pontos de Roteiro','Quase! e Corte Editorial'].includes(name));
