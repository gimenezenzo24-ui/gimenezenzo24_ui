
export enum EnemyType {
  ZOMBIE = 'ZOMBIE',
  ARMED_ZOMBIE = 'ARMED_ZOMBIE',
  MUTANT_ZOMBIE = 'MUTANT_ZOMBIE',
  BOSS = 'BOSS'
}

export interface Entity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  color: string;
}

export interface Player extends Entity {
  score: number;
  level: number;
  kills: number;
  lastAttackTime: number;
}

export interface Enemy extends Entity {
  type: EnemyType;
  speed: number;
  damage: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export interface GameState {
  isPlaying: boolean;
  isGameOver: boolean;
  wave: number;
  tacticalAdvice: string;
}
