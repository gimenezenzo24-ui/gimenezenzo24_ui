
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const PLAYER_SIZE = 40;
export const PLAYER_SPEED = 4;
export const PLAYER_MAX_HP = 100;

export const ATTACK_RANGE = 90;
export const ATTACK_COOLDOWN = 300; // ms

export const IMAGE_URLS = {
  // Un soldado táctico con fondo azul militar
  PLAYER: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=soldier&backgroundColor=334155',
  // Un zombie básico con fondo verde podrido
  ZOMBIE: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=undead&backgroundColor=166534',
  // Un enemigo con armadura o armas con fondo naranja de peligro
  ARMED_ZOMBIE: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=knight&backgroundColor=9a3412',
  // Un mutante deforme y grande con fondo púrpura tóxico
  MUTANT_ZOMBIE: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=ogre&backgroundColor=581c87',
  // Un jefe demoníaco o robótico amenazador con fondo rojo sangre
  BOSS: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=demon&backgroundColor=7f1d1d'
};

export const ENEMY_CONFIGS = {
  ZOMBIE: {
    hp: 100,
    speed: 1.5,
    damage: 3,
    size: 35,
    color: '#4ade80',
    imageKey: 'ZOMBIE'
  },
  ARMED_ZOMBIE: {
    hp: 150,
    speed: 1.2,
    damage: 6,
    size: 40,
    color: '#facc15',
    imageKey: 'ARMED_ZOMBIE'
  },
  MUTANT_ZOMBIE: {
    hp: 300,
    speed: 0.8,
    damage: 10,
    size: 60,
    color: '#a855f7',
    imageKey: 'MUTANT_ZOMBIE'
  },
  BOSS: {
    hp: 2000,
    speed: 1.0,
    damage: 15,
    size: 100,
    color: '#ef4444',
    imageKey: 'BOSS'
  }
};
