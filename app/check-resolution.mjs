export const difficulties = ['Rotineiro', 'Desafiador', 'Difícil', 'Heroico', 'Impossível'];
const thresholds = {
  D: [12, 15, 18, 21, 26], C: [15, 18, 21, 24, 28],
  B: [18, 21, 24, 27, 31], A: [21, 25, 29, 33, 36], S: [5, 8, 10, 15, 20],
};

export function tension(tier, difficulty, base = 0) {
  const value = thresholds[tier]?.[difficulty];
  return value == null ? null : value + (tier === 'S' ? base : 0);
}

export function resolveCheck({total, target, face, fixed = false, attack = false, opposed = false}) {
  const margin = total - target;
  if (opposed) return {outcome: margin === 0 ? 'Empate · repita o Teste' : margin > 0 ? 'Vitória' : 'Derrota'};
  const naturalOne = !attack && face === 1;
  const failed = margin < 0 || naturalOne;
  const outcome = failed ? (margin <= -10 || naturalOne ? 'Corte Editorial' : 'Fracasso') :
    margin >= 10 || (face === 20 && (!attack || !fixed || margin > 0)) ? 'Página Dupla' : 'Sucesso';
  // A p. 212 define Quase! contra Tensão. DEF e 1 natural exigem decisão específica da mesa.
  const almost = attack || naturalOne || !failed ? 0 : margin <= -10 ? -margin - 9 : -margin;
  return {outcome, almost, mitigates: almost > 0 && outcome === 'Corte Editorial', naturalOne};
}

export function defendAgainst({total, defense, bonus = 0, reaction = '', canReact = false, physical = false, face, fixed}) {
  const accepted = canReact && (reaction === 'dodge' || reaction === 'block' && physical);
  const target = defense + (accepted ? bonus : 0);
  const result = resolveCheck({total,target,face,fixed,attack:true});
  return {...result,target,accepted,hit:total>=target};
}
