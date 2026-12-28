import {decisionText} from './decisions.mjs';
import {originBenefits} from './entropy.mjs';
import {conditionCount,markConditions} from './play.mjs';
import { tierNumber,equipmentById } from './entropy-data.mjs';
import { defenseValues,canReact, detCost, payAction, recordPlay } from './combat.mjs';
import {skillText} from './hero-guide.mjs';
import {archetypes} from './entropy-data.mjs';

function skillActions(use,rows){
  return rows.map(([skill,det=0,actions=0,points=false,rescue=false])=>{
    const owner=archetypes.find(a=>a.skills.includes(skill));
    if(!owner) throw Error(skill);
    return {id:'skill-'+skill.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-'),
      name:skill,skill,use,det,actions,points,rescue,note:skillText(owner,skill)};
  });
}

const abilities = [
  ...skillActions('editionUses',[
    ['Amigo de um Amigo'],['Eu Sigo Outras Regras'],['Requisição Soberana',4,1,false,true],
    ['Mundo de Papelão'],['Aura Soberana',3,1,false,true],['Sorte de Principiante'],
    ['Entrada Triunfal'],['Formação!'],['Força dos Ancestrais'],['Cobaia Número 10'],
    ['Honrando o Manto',0,0,true,true],
    ...['Assistência Superior','Preparo','Bláblalogia','Você Sabe Com Quem Está Falando?',
        'Só Eu Achei Isso Estranho?','Gran Finale','Contra a Máquina','O Juramento','Lá Na Minha Terra…'].map(k=>[k,0,0,true]),
  ]),
  ...skillActions('sceneUses',[
    ['Lobo Solitário'],['Marca do Escolhido'],['Ninguém Fica Para Trás!'],['Eu sou a Noite'],
    ['Cinto de Utilidades',3],['Frente Unificada',3,1],['Voz do Embaixador',2,1],
    ['Quebra-Correntes',2],['Xeque-Mate',0,1],['Estilo Novo!'],['Peso do Símbolo',4],
    ['É Meu Primeiro Dia!',2],['Distração Engraçadinha',2,1],['Conquistando o Público',3,1,false,true],
    ['Discurso Bombástico',3],
  ]),
  ...skillActions('roundUses',[['Jogo Sujo',2,1]]),
  {id:'palace',skill:'Sangue Azul',name:'Pedido ao palácio',use:'editionUses',note:'Solicite um item comum ou veículo civil.'},
  {id:'rank',skill:'Sangue Azul',name:'Invocar posição',det:2,note:'Vantagem no Teste social.'},
  {id:'amulet',name:'Amuleto Mágico',knowledge:'ocultismo',use:'editionUses'},
  {id:'magic-search',name:'Faro Mágico',knowledge:'ocultismo',use:'editionUses',note:'Detecte criaturas, artefatos e feitiços no Local.'},
  {id:'mechanic',name:'Reparar objeto',knowledge:'engenharia',use:'sceneUses',note:'Conserte um objeto defeituoso.'},
  {id:'blueprint',name:'Obter planta',knowledge:'engenharia',det:3,note:'Com tempo disponível, obtenha a planta da construção.'},
  {id:'shelter',name:'Encontrar abrigo',knowledge:'sobrevivencia',use:'editionUses',note:'Abrigue o grupo em um ambiente hostil.'},
  {id:'stunt',name:'Manobra arriscada',knowledge:'pilotagem',use:'sceneUses',note:'Sucesso automático na manobra.'},
  {id:'jump',name:'Salto extraordinário',knowledge:'acrobacia',use:'editionUses',note:'Faça um salto ou deslocamento aéreo extraordinário sem rolar.'},
  {id:'corporate',name:'Resolver nos bastidores',knowledge:'mundo-corporativo',use:'editionUses',note:'Receba 1 Ponto de Roteiro Individual para tratar de uma consequência social, legal ou de reputação.'},
  {id:'procedure',name:'Procedimento médico',knowledge:'medicina',use:'editionUses',note:'Com uma Cena e recursos adequados, restaure toda a DET e retire as Condições e os Status negativos do alvo.'},
  {id:'order',name:'Dar ordem',knowledge:'lideranca',limit:1,use:'editionUses',note:'Dê a ordem a si ou a um aliado.'},
  {id:'first-aid',name:'Primeiros Socorros',knowledge:'medicina',limit:0,actions:3,use:'sceneUses',note:'Retire uma Caixa de outro personagem.'},
  {id:'green-flight',name:'Voo do Anel Verde',power:'anel-do-lanterna-verde',use:'sceneUses',det:1,note:'Voo no Grau do Anel até o fim da Cena.'},
  {id:'violet-flight',name:'Voo do Anel Violeta',power:'anel-da-lanterna-violeta',use:'sceneUses',det:1,note:'Voo no Grau do Anel até o fim da Cena.'},
  {id:'database',name:'Banco de Dados',power:'anel-do-lanterna-verde',det:3,note:'Faça até três perguntas nesta Cena sobre pessoa, lugar ou história.'},
  {id:'heart',name:'Ler o Coração',power:'anel-da-lanterna-violeta',det:3,note:'Descubra vínculos e lealdades. Aplique Vantagem nos próximos Testes de Mente e Espírito contra o alvo.'},
  {id:'nabu',name:'Conselho de Nabu',power:'elmo-do-destino',use:'editionUses',note:'Peça ao Editor um conselho enigmático de Nabu.'},
  {id:'neighbours',name:'Favor da Vizinhança',trait:'cria-de-coral-gate',use:'editionUses',note:'Em Coral Gate, escolha uma informação, abrigo ou Apetrecho improvisado.'},
  {id:'car',name:'Carro Tunado',trait:'bandoleiro',use:'sceneUses',det:2,note:'Seu veículo chegou à sua Zona.'},
  {id:'style',name:'Cara Descolado',trait:'bandoleiro',use:'editionUses',note:'Repita com estilo o Teste que falhou.'},
  {id:'news',name:'Faro para Notícias',trait:'reporter-da-vbn',use:'editionUses',note:'Peça ao Editor o furo para cobertura imediata.'},
  {id:'sonic',name:'Barreira Sônica',power:'ataque-supersonico',grade:2,reaction:true,actions:1,det:2},
  {id:'deflect',name:'Defletir',power:'braceletes-da-submissao',requires:'velocidade-sobre-humana',use:'roundUses',actions:1,reaction:true,det:2},
  {id:'shock',name:'Onda de Choque',power:'braceletes-da-submissao',requires:'superforca',det:3,actions:1,note:'Alvos Adjacentes opõem Resistência à sua Potência. Na falha, sofrem um Dado de Dano e ficam Caídos.'},
  {id:'hour',name:'A Hora Dourada',power:'ampulheta-do-homem-hora',actions:1,use:'editionUses',note:'Superforça, Resistência Aprimorada e Velocidade Sobre-Humana até o fim da Cena. Depois, 1 DET, Cansado e Ferido.'},
  {id:'jet',name:'Propulsão a Jato',power:'mochila-a-jato',actions:1,note:'Voo ativo no Grau da Mochila.'},
  {id:'scarab',name:'Ativando o Escaravelho',power:'o-escaravelho',actions:3,note:'Manutenção automática de 1 DET por Rodada.'},
  {id:'recover-energy',name:'Recarga Energética',power:'absorcao-de-energia',grade:3,use:'sceneUses',note:'Absorva energia de uma fonte próxima e recupere uma Condição.'},
  {id:'memory',name:'Absorção de Memória',power:'duplicacao',grade:4,note:'Desfaça um clone, recupere uma Condição e receba Vantagem no primeiro Teste.'},
  {id:'case',name:'Caso Arquivado',archetype:'detetive',use:'editionUses',note:'Até o fim da Cena, escolha Interação social ao testar. A Desvantagem entra no cálculo.'},
  {id:'inspire',name:'Presença Inspiradora',skill:'Presença Inspiradora',use:'roundUses',det:3},

  { id: 'biochem', name:'Análise Bioquímica', power:'hiperosmia', actions:1, det:1, note:'Analise algo Próximo ou perceba mentira pelo suor. Vantagem na próxima interação social com o alvo.' },
  { id: 'notes', name: 'Caderno de Anotações', skill: 'Caderno de Anotações', use: 'editionUses', note: 'Revele um detalhe ou conexão. Recebeu 1 Ponto de Roteiro.' },
  { id: 'documents', name: 'Documentos Falsos', knowledge: 'espionagem', use: 'editionUses', note: 'Crie documentos para uma pessoa.' },
  { id: 'contact', name: 'Eu Conheço um Cara', knowledge: 'mundo-do-crime', use: 'editionUses', note: 'Combine o favor com o Editor.' },
  { id: 'escape', name: 'Rota de Fuga', knowledge: 'mundo-do-crime', use: 'editionUses', det: 2, note: 'Encontre uma saída secreta urbana.' },
  { id: 'free', name: 'Escapista', knowledge: 'subterfugio', use: 'editionUses', note: 'Escape da prisão ou das algemas.' },
  { id: 'surprise', name: 'Golpe Desprevenido', knowledge: 'subterfugio', use: 'sceneUses', note: 'Após acertar um alvo que desconhecia sua presença, role um Dado de Dano extra.' },
  { id: 'truth-question', name: 'Você Não Aguenta a Verdade!', knowledge: 'investigacao', use: 'sceneUses', note: 'Use uma frase de efeito no interrogatório e role um Dado de Dano contra a DET do alvo.' },
  { id: 'hint', name: 'Tenho um Palpite', knowledge: 'investigacao', use: 'editionUses', note: 'Pergunte ao Editor sobre o caso para obter uma pista útil.' },
  { id: 'deduce', name: 'Elementar!', skill: 'Elementar!', det: 3, note: 'Na cena do crime, faça uma das quatro perguntas ao Editor.' },
  { id: 'detect-lie', name: 'Só Mais Uma Coisa…', skill: 'Só Mais Uma Coisa…', use: 'editionUses', note: 'Detecte mentiras até o fim da Cena.' },
  { id: 'interrogate', name: 'Inquisidor', skill: 'Inquisidor', det: 2, note: 'Um capanga conta o que sabe.' },
  { id: 'scent', use:'sceneUses', name: 'Olfato Especial', power: 'olfato-especial', det: 1, note: 'Nesta Cena, escolha Mente e Olfato Especial no próximo teste que depender do cheiro. A Torre soma +2 por Grau sem cobrar de novo.' },
  { id: 'bleed', name: 'Tudo Pode Ser Cortado', power: 'presas-garras', actions: 1, det: 1, note: 'Após acertar com armas naturais, dispute Potência contra Resistência. Se vencer, Sangramento por uma Rodada.' },
  { id: 'feral', name: 'Fúria Feral', power: 'presas-garras', grade: 2, actions: 1, det: 2, use: 'sceneUses', note: 'Penalidade por ataque anterior ajustada para 4 até o fim da Cena.' },
  { id: 'block', name: 'Bloquear', reaction: true, actions: 1, note: 'Contra um ataque físico.' },
  { id: 'dodge', name: 'Esquivar', reaction: true, actions: 1 },
  { id: 'giant', name: 'Ativar Gigantificação', power: 'forma-gigante', actions: 1, det: 2, note: '+2 Potência, +2 Resistência e +1 RD por Grau. Manutenção de 1 DET ao avançar o turno.' },
  { id: 'brace', name: 'Aguentar o Tranco', power: 'resistencia-aprimorada', actions: 2, det: 1, note: 'Some o Grau à RD aplicável ao próximo ataque até seu próximo Turno.' },
  { id: 'tickles', name: 'Faz Cócegas', power: 'invulnerabilidade', reaction: true, actions: 1, det: 1, use: 'sceneUses', note: 'Reaja a uma Página Dupla de ataque contra você para anular o ataque.' },
  { id: 'accelerated', name: 'Movimento Acelerado', power: 'forca-de-aceleracao', reaction: true, actions: 1, det: 1, note: 'Faça uma Ação de Movimento fora do seu Turno.' },
  { id: 'speed-rescue', name: 'Resgate Relâmpago', power: 'forca-de-aceleracao', actions: 1, det: 6, note: 'Em Cena de Resgate, salve os civis no mesmo Local.' },
  { id: 'rapid-mind', name: 'Mente Acelerada', power: 'forca-de-aceleracao', actions: 1, det: 1, note: 'Ganhe Vantagem no próximo Teste de Mente sobre o assunto da fonte consultada.' },
  { id: 'scan', name: 'Varredura Completa', power: 'forca-de-aceleracao', grade: 3, actions: 1, det: 4, note: 'O Editor revela um detalhe, uma pista ou a posição dos inimigos.' },
  { id: 'phase', name: 'Vibração Molecular', power: 'forca-de-aceleracao', grade: 3, move: true, actions: 1, det: 4, note: 'Atravesse uma barreira durante o movimento.' },
  { id: 'here', name: 'Tô Aqui!', power: 'forca-de-aceleracao', grade: 3, reaction: true, actions: 1, det: 4, use: 'roundUses', note: 'Reaja ao ser alvo de um ataque. Anule o Dano e reapareça Próximo à fonte.' },
  { id: 'speed-item', name: 'É pra Já! · item comum', power: 'forca-de-aceleracao', grade: 2, use: 'editionUses', note: 'Obtenha um item comum que esteja no mesmo Local.' },
  { id: 'speed-move', name: 'É pra Já! · movimento antes ou depois de atacar', power: 'forca-de-aceleracao', grade: 2, move: true, actions: 0, use: 'turnUses', note: 'Uma Ação de Movimento gratuita por Turno, antes ou depois de um Ataque.' },
  { id: 'truth', name: 'Verdade e Justiça', skill: 'Verdade e Justiça', det: 4, use: 'sceneUses',
    note: 'Passe no Teste para revelar a verdade, mostrar o invisível ou expor corrupção.' },
];

export function combatAbilities(sheet, stats) {
  const { scene } = sheet;
  const movementBlocked = scene.statuses.some((status) => ['Imobilizado', 'Congelado'].includes(status));
  return abilities.filter((item) =>
    (!item.trait||hasTrait(sheet,stats,item.trait)) && (!item.requires||stats.powerGrade(item.requires)) &&
    (!['scarab','jet'].includes(item.id)||!scene.sceneUses.includes(item.id)) && (!item.archetype||item.archetype===sheet.archetype) && (!item.power || stats.powerGrade(item.power) >= (item.grade ?? 1)) &&
    (!item.knowledge || stats.gifts.knowledge.has(item.knowledge) || sheet.knowledge.some(k=>k.key===item.knowledge)) &&
    (!item.skill || sheet.skills.some((skill) => skill.toLowerCase() === item.skill.toLowerCase())) &&
    (item.id !== 'giant' || !stats.giant)
  ).map((item) => {
    if(item.id==='amulet'){
      const row=sheet.knowledge.find(t=>t.key==='ocultismo');
      if(row?.answers.amulet) item={...item,name:'Amuleto · '+row.answers.amulet,note:decisionText(row,sheet)};
    }
    if(item.limit!=null){
      const total=tierNumber(sheet.tier)+item.limit;
      const used=scene[item.use].filter(id=>id.startsWith(item.id+'-')).length;
      item={...item,id:item.id+'-'+Math.min(total,used+1),name:item.name+' · '+used+'/'+total};
    }
    const movement = item.move || item.id === 'accelerated';
    const actions = (item.actions ?? 0) + Number(Boolean(movement) && scene.statuses.includes('Lento'));
    const det = detCost(sheet, item.det ?? 0, actions, Boolean(item.power && item.det));
    const reset={roundUses:'Volta na próxima rodada',turnUses:'Volta no próximo turno',sceneUses:'Volta na próxima cena',editionUses:'Volta na próxima Edição'};
    const reason=(item.rescue||item.id==='speed-rescue') && scene.mode!=='resgate' ? 'Só em Resgate' :
      item.skill==='Força dos Ancestrais'&&!conditionCount(sheet)?'Nenhuma Condição marcada':
      item.id==='scarab'&&!stats.currentDeterm?'Exige Determinação':
      item.use&&scene[item.use].includes(item.id)?reset[item.use]:
      item.reaction&&scene.reacted?'Você já reagiu nesta rodada':
      movement&&movementBlocked?'Movimento impedido por '+scene.statuses.filter(s=>['Imobilizado','Congelado'].includes(s)).join(' e '):
      sheet.scene.mode!=='livre'&&actions>scene.actions?'Ações insuficientes':det>stats.currentDeterm?'Determinação insuficiente':
      item.reaction&&!canReact(sheet)?'Reação indisponível':'';
    return { ...item, actions, det, reason, disabled:Boolean(reason) };
  });
}

export function useCombatAbility(sheet, stats, id) {
  if (id === 'end-giant' && stats.giant) {
    sheet.scene.giant = false;
    recordPlay(sheet, 'Gigantificação encerrada');
    return true;
  }
  const ability = combatAbilities(sheet, stats).find((item) => item.id === id);
  if (!ability || ability.disabled || !payAction(sheet, stats, ability.actions, ability.det, ability.reaction)) return false;
  if (ability.use) sheet.scene[ability.use].push(id);
  if(['hour','scarab','jet'].includes(id)) sheet.scene.sceneUses.push(id);
  const defenses=defenseValues(sheet,stats);
  if(id==='deflect'||id==='sonic') ability.note='Defesa contra o Ataque à Distância · '+defenses[id];
  if(['recover-energy','memory'].includes(id)) markConditions(sheet,conditionCount(sheet)-1);
  if(id==='memory'&&!sheet.scene.sceneUses.includes('memory')) sheet.scene.sceneUses.push('memory');
  if(id==='case') sheet.scene.sceneUses.push('case-active');
  if(id==='inspire') ability.note='Aliados que veem ou ouvem você recebem +'+tierNumber(sheet.tier)+' na próxima rolagem.';
  if(ability.skill==="Força dos Ancestrais") markConditions(sheet,conditionCount(sheet)-1);
  if(ability.skill==="Ninguém Fica Para Trás!") markConditions(sheet,conditionCount(sheet)+1);
  if(ability.skill==="Jogo Sujo") ability.note="Some "+(2*tierNumber(sheet.tier))+" ao Dano do acerto.";
  if(ability.skill==="Mundo de Papelão"||ability.skill==="Entrada Triunfal") sheet.scene.sceneUses.push(id);
  if (ability.points || id === "notes"||id==='corporate') sheet.scene.points++;
  if (id === 'giant') sheet.scene.giant = true;
  if (id === 'brace') sheet.scene.brace = true;
  const defense = defenses[id];
  const result = id === 'block' || id === 'dodge' ? 'Defesa ' + defense : ability.note;
  recordPlay(sheet, [ability.name, ability.actions ? ability.actions + (ability.actions===1?' Ação':' Ações') : '', ability.det ? ability.det + ' DET' : '', result].filter(Boolean).join(' · '));
  return true;
}

export const hasTrait = (sheet, stats, id) => stats.gifts.traits.has(id) || sheet.traits.some(({ key }) => key === id);

export function obtainGadget(sheet, stats, key) {
  if (!Object.hasOwn(equipmentById, key) || equipmentById[key].group !== 'Apetrecho' ||
      !hasTrait(sheet, stats, 'apetrechos-de-bolso') || sheet.scene.sceneUses.includes('pocket') ||
      sheet.scene.pocket.includes(key) || !payAction(sheet, stats, 0, 1)) return false;
  sheet.scene.pocket.push(key);
  sheet.scene.sceneUses.push('pocket');
  recordPlay(sheet, 'Apetrechos de Bolso · ' + equipmentById[key].name + ' obtido por 1 DET');
  return true;
}

export function carriedGadgets(sheet) {
  return [
    ...sheet.equipment.filter(({ key }) => Object.hasOwn(equipmentById, key) && equipmentById[key].group === 'Apetrecho'),
    ...(sheet.scene.techGadget&&(originBenefits(sheet).knowledge.has('tecnologia')||sheet.knowledge.some(t=>t.key==='tecnologia'))?[{id:'tech',key:sheet.scene.techGadget}]:[]),
    ...sheet.scene.pocket.map((key) => ({ id: 'pocket:' + key, key })),
  ];
}

export function useGadget(sheet, stats, id) {
  const item = carriedGadgets(sheet).find((entry) => entry.id === id);
  const uses = sheet.scene.uses[id] ?? 3;
  if (!item || uses < 1 || !payAction(sheet, stats, 1)) return false;
  sheet.scene.uses[id] = uses - 1;
  recordPlay(sheet, equipmentById[item.key].name + ' · 1 Ação · ' + (uses - 1) + ' uso(s) restante(s)');
  return true;
}

export function startSheetEdition(sheet) {
  sheet.scene.environment.languages=[];
  sheet.scene.uses = {};
  sheet.scene.editionUses = [];
  sheet.scene.immortalUsed = false;
  sheet.scene.immortalOffered = false;
  sheet.scene.immortalPending = false;
  sheet.scene.points = 0;
  recordPlay(sheet, 'Nova Edição · usos por Edição e Apetrechos repostos');
}
