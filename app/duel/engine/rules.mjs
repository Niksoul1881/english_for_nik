import { Phase } from './state.mjs';

export const comboMultiplier = (streak, c) => Math.min(1 + c.comboStep * Math.max(0, streak), c.comboCap);
export const attackDamage = (streak, special, c) =>
  Math.floor(c.damage * (special ? c.specialMultiplier : 1) * comboMultiplier(streak, c) + 1e-10);

export function advance(s) {
  switch (s.phase) {
    case Phase.IDLE: return {...s, phase: Phase.INTRO};
    case Phase.INTRO: return {...s, phase: Phase.PLAYER_ATTACK};
    case Phase.RESOLVE:
      return {...s, phase: s.enemyHp === 0 || s.resolution.phase === Phase.ENEMY_ATTACK ? Phase.CHECK_END : Phase.ENEMY_ATTACK};
    case Phase.CHECK_END: {
      if (s.enemyHp === 0 || s.playerHp === 0 || s.round >= s.maxRounds) {
        return {...s, phase: Phase.RESULT, result: s.enemyHp === 0 || s.playerHp > s.enemyHp ? 'win' : 'loss'};
      }
      return {...s, phase: Phase.PLAYER_ATTACK, round: s.round + 1, resolution: null};
    }
    default: return s;
  }
}

export function useHint(s) {
  if (![Phase.PLAYER_ATTACK, Phase.ENEMY_ATTACK].includes(s.phase) || s.help) return s;
  return {...s, combo: 0, special: false, help: true};
}

export function resolve(s, answer, c) {
  if (![Phase.PLAYER_ATTACK, Phase.ENEMY_ATTACK].includes(s.phase)) return s;
  const attack = s.phase === Phase.PLAYER_ATTACK, correct = Boolean(answer.correct) && !answer.timeout;
  const combo = correct ? s.combo + 1 : 0;
  const specialUsed = attack && s.special && answer.type === 'listen';
  const free = s.help || s.streakWrong >= c.helpAfter || answer.timeout;
  const damage = attack
    ? (correct ? attackDamage(combo, specialUsed, c) : 0)
    : (!correct && !free ? c.damage : 0);
  const streakWrong = correct || free ? 0 : s.streakWrong + 1;
  return {...s,
    phase: Phase.RESOLVE, combo, bestCombo: Math.max(s.bestCombo, combo),
    mistakes: s.mistakes + Number(!correct), streakWrong, help: streakWrong >= c.helpAfter,
    special: correct && ((!specialUsed && s.special) || combo % c.specialEvery === 0),
    answered: s.answered + 1, correct: s.correct + Number(correct),
    enemyHp: attack ? Math.max(0, s.enemyHp - damage) : s.enemyHp,
    playerHp: attack ? s.playerHp : Math.max(0, s.playerHp - damage),
    resolution: {phase: s.phase, damage, correct, special: specialUsed, free}
  };
}
