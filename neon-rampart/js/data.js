// Game data: units, enemies, upgrades, spells. All original to Neon Rampart.

const W = 960, H = 540, GROUND = 430;
const BASTION_X = 110;   // front edge of the player's castle
const KEEP_X = 850;      // front edge of the enemy castle
const BALLISTA = { x: 72, y: 222 };

//// Player units: the Rampart Runners (cyan neon stick fighters).
// move: how the fighter travels. dash = burst sprints, glide = hover-skates,
// jog = steady run, stomp = heavy strides, scuttle = low skitter, float = no legs.
const UNIT_TYPES = [
  { id: 'scribbler', name: 'Twin Fang', cost: 30,  cd: 1.2, hp: 60,  dmg: 10, range: 20,  atk: 0.8, speed: 46, unlock: 1,
    color: '#38f6ff', weapon: 'daggers', move: 'dash' },
  { id: 'lancer',    name: 'Spin Glaive', cost: 60, cd: 2.5, hp: 85, dmg: 15, range: 46, atk: 1.0, speed: 40, unlock: 2,
    color: '#7dff6a', weapon: 'glaive', move: 'glide' },
  { id: 'slinger',   name: 'Disc Slinger', cost: 85, cd: 3.5, hp: 45, dmg: 13, range: 200, atk: 1.5, speed: 38, unlock: 3,
    color: '#ffd23d', weapon: 'disc', move: 'jog', ranged: true },
  { id: 'golem',     name: 'Drill Titan', cost: 170, cd: 8, hp: 340, dmg: 32, range: 28, atk: 1.7, speed: 24, unlock: 5,
    color: '#b78cff', weapon: 'drill', move: 'stomp', big: 1.5 },
];

// Enemies: the Glitch Swarm, neon monsters that fight with claws, jaws and acid.
const ENEMY_TYPES = {
  blot:    { name: 'Skitterling', hp: 40,   dmg: 8,  range: 16,  atk: 0.9, speed: 50, reward: 7,  color: '#ff3b5c', look: 'skitter', move: 'scuttle', from: 1, size: 1.15 },
  horn:    { name: 'Mauler',      hp: 115,  dmg: 15, range: 22,  atk: 1.2, speed: 36, reward: 16, color: '#ff7a2f', look: 'mauler', move: 'march', from: 2, size: 1.2 },
  spitter: { name: 'Spore Eye',   hp: 50,   dmg: 10, range: 165, atk: 1.6, speed: 38, reward: 14, color: '#ff4fd8', look: 'eye', move: 'float', from: 3, ranged: true },
  hulk:    { name: 'Behemoth',    hp: 420,  dmg: 32, range: 30,  atk: 1.8, speed: 22, reward: 45, color: '#ff2a2a', look: 'behemoth', move: 'stomp', from: 4, size: 1.6 },
  boss:    { name: 'The Overmaw', hp: 1600, dmg: 55, range: 36, atk: 2.0, speed: 18, reward: 200, color: '#ff1f6b', look: 'maw', move: 'float', from: 99, size: 2.2, boss: true },
};

// Speed multiplier over a stride; each averages about 1 so balance is unchanged.
function moveFactor(move, p) {
  if (move === 'dash') return Math.max(0, Math.sin(p * 0.5)) * Math.PI;
  if (move === 'stomp') return 0.3 + Math.max(0, Math.sin(p * 0.6)) * 2.2;
  if (move === 'scuttle') return 1 + 0.45 * Math.sin(p * 2);
  return 1;
}

const SPELLS = [
  { id: 'rain',  name: 'Orbital Strike', mana: 40, key: 'Q', desc: 'Plasma rains on the enemy front line' },
  { id: 'freeze',name: 'Stasis Field',   mana: 30, key: 'W', desc: 'Slows every enemy for a few seconds' },
  { id: 'mend',  name: 'Nano Repair',    mana: 50, key: 'E', desc: 'Repairs your Rampart' },
];

// Upgrades bought with cores between stages.
const UPGRADES = [
  { id: 'boltDmg',  name: 'Overcharge',  max: 10, base: 2, desc: l => `Cannon damage +${l * 25}%` },
  { id: 'multi',    name: 'Split barrel',      max: 3,  base: 6, desc: l => `${l + 1} orb${l ? 's' : ''} per shot` },
  { id: 'reload',   name: 'Rapid cycler',    max: 6,  base: 3, desc: l => `Reload -${l * 12}%` },
  { id: 'pierce',   name: 'Phase rounds',     max: 4,  base: 4, desc: l => `Orbs pass through ${l + 1} foe${l ? 's' : ''}` },
  { id: 'wall',     name: 'Shield plating',  max: 10, base: 2, desc: l => `Rampart HP +${l * 20}%` },
  { id: 'goldRate', name: 'Credit miner',     max: 8,  base: 2, desc: l => `Credit income +${l * 15}%` },
  { id: 'ink',      name: 'Power cell', max: 8,  base: 2, desc: l => `Energy max +${l * 15}, regen +${l * 10}%` },
  { id: 'train',    name: 'Combat software', max: 10, base: 3, desc: l => `Units HP and damage +${l * 12}%` },
  { id: 'rain',     name: 'Orbital Strike', max: 5,  base: 4, desc: l => l ? `Ability level ${l}` : 'Unlock Orbital Strike' },
  { id: 'freeze',   name: 'Stasis Field', max: 5,  base: 4, desc: l => l ? `Ability level ${l}` : 'Unlock Stasis Field' },
  { id: 'mend',     name: 'Nano Repair', max: 5,  base: 5, desc: l => l ? `Ability level ${l}` : 'Unlock Nano Repair' },
];

function upgradeCost(u, level) { return u.base + level * Math.ceil(u.base * 0.8); }
