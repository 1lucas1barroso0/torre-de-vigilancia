import { integer, uid } from './entropy.mjs';
import { tierOrder } from './entropy-data.mjs';

export const clockSizes = [2, 4, 6, 8];
export const editorTemplates = {
  apagao: { title: 'Apagão', tier: 'D', size: 6, target: 15, disaster: 8, impact: 1,
    protocol: 'Mantenha os serviços essenciais funcionando, socorra quem ficou isolado e restaure a energia. Combine as prioridades técnicas e sociais com a mesa.' },
  'acidente-nuclear': { title: 'Acidente Nuclear', tier: 'B', size: 6, target: 22, disaster: 12, impact: 3,
    protocol: 'Retire a população da área ameaçada e coordene a contenção com os especialistas do cenário.' },
};
const outcomes = {
  sucesso: { disaster: 1, clock: 0 },
  dupla: { disaster: 3, clock: 0 },
  fracasso: { disaster: 0, clock: 1 },
  corte: { disaster: 0, clock: 2 },
  perigo: { disaster: 0, clock: 1 },
};

export function normalizeEditorScene(raw) {
  const size = clockSizes.includes(Number(raw?.size)) ? Number(raw.size) : 4;
  const catastrophe = raw?.catastrophe === true;
  return {
    id: typeof raw?.id === 'string' && /^[\w-]{1,95}$/.test(raw.id) ? raw.id : uid(),
    title: typeof raw?.title === 'string' ? raw.title.trim().slice(0, 120) : '',
    consequence: typeof raw?.consequence === 'string' ? raw.consequence.trim().slice(0, 450) : '',
    protocol: typeof raw?.protocol === 'string' ? raw.protocol.trim().slice(0, 1200) : '',
    tier: tierOrder.includes(raw?.tier) ? raw.tier : '',
    template: Object.hasOwn(editorTemplates, raw?.template) ? raw.template : '',
    catastrophe, combat: !catastrophe && raw?.combat === true, size,
    clock: integer(raw?.clock ?? 0, 0, size),
    target: catastrophe ? integer(raw?.target ?? 15, 1, 500) : null,
    disaster: catastrophe ? integer(raw?.disaster ?? 8, 0, 100) : null,
    integrity: integer(raw?.integrity ?? 10, 1, 10),
    impact: catastrophe ? integer(raw?.impact ?? 1, 0, 9) :
      raw?.collateral === true ? (size === 8 ? 3 : size === 6 ? 2 : 1) : 0,
    collateral: raw?.collateral === true,
    result: ['contida', 'consequencia'].includes(raw?.result) ? raw.result : '',
  };
}

export function resolveEditorScene(scene, outcome) {
  if (outcome === 'integridade') return { ...scene, integrity: Math.max(1, scene.integrity - 1) };
  if (scene.result) return scene;
  if (outcome === 'objetivo' && !scene.catastrophe) return { ...scene, result: 'contida' };
  if (scene.combat || !Object.hasOwn(outcomes, outcome)) return scene;
  const next = { ...scene };
  const effect = outcomes[outcome];
  if (next.catastrophe) {
    next.disaster = Math.max(0, next.disaster - effect.disaster);
    if (next.disaster === 0) next.result = 'contida';
  }
  next.clock = Math.min(next.size, next.clock + effect.clock);
  if (next.clock === next.size && !next.result) {
    next.result = 'consequencia';
    next.integrity = Math.max(1, next.integrity - next.impact);
  }
  return next;
}

export function reviseEditorScene(scene, changes) {
  const next = normalizeEditorScene({ ...scene, ...changes, id: scene.id });
  if (next.result === 'consequencia') next.clock = next.size;
  else next.clock = Math.min(next.clock, next.size - 1);
  if (next.catastrophe) next.disaster = next.result === 'contida' ? 0 : Math.max(1, next.disaster);
  return next;
}
