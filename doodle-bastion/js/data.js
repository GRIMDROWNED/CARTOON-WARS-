// Game data: units, enemies, upgrades, spells. All original to Doodle Bastion.

const W = 960, H = 540, GROUND = 430;
const BASTION_X = 110;   // front edge of the player's castle
const KEEP_X = 850;      // front edge of the enemy castle
const BALLISTA = { x: 72, y: 222 };

// Player units: the Scribble Squad (blue-ink stick folk).
const UNIT_TYPES = [
  { id: 'scribbler', name: 'Scribbler', cost: 30,  cd: 1.2, hp: 60,  dmg: 10, range: 18,  atk: 0.8, speed: 46, unlock: 1,
    color: '#3b5fd0', weapon: 'pencil' },
  { id: 'lancer',    name: 'Ruler Lancer', cost: 60, cd: 2.5, hp: 85, dmg: 15, range: 40, atk: 1.0, speed: 40, unlock: 2,
    color: '#2a9d8f', weapon: 'ruler' },
  { id: 'slinger',   name: 'Eraser Slinger', cost: 85, cd: 3.5, hp: 45, dmg: 13, range: 190, atk: 1.5, speed: 38, unlock: 3,
    color: '#e07a1f', weapon: 'sling', ranged: true },
  { id: 'golem',     name: 'Clip Golem', cost: 170, cd: 8, hp: 340, dmg: 32, range: 26, atk: 1.7, speed: 24, unlock: 5,
    color: '#7a7a8c', weapon: 'fists', big: 1.6 },
];

// Enemies: the Smudge Horde (purple ink blots with horns).
const ENEMY_TYPES = {
  blot:    { name: 'Blotling',  hp: 40,   dmg: 8,  range: 16,  atk: 0.9, speed: 50, reward: 7,  color: '#7b3fa0', from: 1 },
  horn:    { name: 'Hornhead',  hp: 115,  dmg: 15, range: 22,  atk: 1.2, speed: 36, reward: 16, color: '#a0336e', from: 2, size: 1.15 },
  spitter: { name: 'Spitter',   hp: 50,   dmg: 10, range: 165, atk: 1.6, speed: 38, reward: 14, color: '#4f8a3a', from: 3, ranged: true },
  hulk:    { name: 'Smear Hulk', hp: 420, dmg: 32, range: 28,  atk: 1.8, speed: 22, reward: 45, color: '#3d2c5c', from: 4, size: 1.7 },
  boss:    { name: 'Grand Smear', hp: 1600, dmg: 55, range: 34, atk: 2.0, speed: 18, reward: 200, color: '#1f1030', from: 99, size: 2.4, boss: true },
};

const SPELLS = [
  { id: 'rain',  name: 'Ink Rain', mana: 40, key: 'Q', desc: 'Bolts fall on the enemy front line' },
  { id: 'freeze',name: 'Chill',    mana: 30, key: 'W', desc: 'Slows every enemy for a few seconds' },
  { id: 'mend',  name: 'Mend',     mana: 50, key: 'E', desc: 'Repairs your Bastion' },
];

// Upgrades bought with ink drops between stages.
const UPGRADES = [
  { id: 'boltDmg',  name: 'Sharper bolts',  max: 10, base: 2, desc: l => `Ballista damage +${l * 25}%` },
  { id: 'multi',    name: 'Twin rack',      max: 3,  base: 6, desc: l => `${l + 1} bolt${l ? 's' : ''} per shot` },
  { id: 'reload',   name: 'Quick crank',    max: 6,  base: 3, desc: l => `Reload -${l * 12}%` },
  { id: 'pierce',   name: 'Drill tips',     max: 4,  base: 4, desc: l => `Bolts pass through ${l + 1} foe${l ? 's' : ''}` },
  { id: 'wall',     name: 'Thicker walls',  max: 10, base: 2, desc: l => `Bastion HP +${l * 20}%` },
  { id: 'goldRate', name: 'Coin press',     max: 8,  base: 2, desc: l => `Gold income +${l * 15}%` },
  { id: 'ink',      name: 'Bigger inkwell', max: 8,  base: 2, desc: l => `Ink max +${l * 15}, regen +${l * 10}%` },
  { id: 'train',    name: 'Drill sergeant', max: 10, base: 3, desc: l => `Units HP and damage +${l * 12}%` },
  { id: 'rain',     name: 'Ink Rain',       max: 5,  base: 4, desc: l => l ? `Spell level ${l}` : 'Unlock the Ink Rain spell' },
  { id: 'freeze',   name: 'Chill',          max: 5,  base: 4, desc: l => l ? `Spell level ${l}` : 'Unlock the Chill spell' },
  { id: 'mend',     name: 'Mend',           max: 5,  base: 5, desc: l => l ? `Spell level ${l}` : 'Unlock the Mend spell' },
];

function upgradeCost(u, level) { return u.base + level * Math.ceil(u.base * 0.8); }
