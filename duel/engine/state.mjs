export const Phase = Object.freeze({
  IDLE: 'IDLE', INTRO: 'INTRO', PLAYER_ATTACK: 'PLAYER_ATTACK',
  ENEMY_ATTACK: 'ENEMY_ATTACK', RESOLVE: 'RESOLVE', CHECK_END: 'CHECK_END', RESULT: 'RESULT'
});

export function createBattle(config, enemy, {level = 1, light = false} = {}) {
  const maxRounds = light ? config.lightRounds : config.rounds[level - 1];
  if (!maxRounds || enemy.hp <= 0) throw new RangeError('Invalid battle setup');
  return {
    phase: Phase.IDLE, level, enemyHp: enemy.hp, playerHp: config.playerHp,
    maxRounds, round: 1, combo: 0, bestCombo: 0, mistakes: 0, streakWrong: 0,
    answered: 0, correct: 0, special: false, help: false, result: null, resolution: null
  };
}
