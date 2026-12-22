// Game data: worlds, troops, enemies, upgrades, abilities. All original to Neon Rampart.
// See DESIGN.md at the repo root for the progression plan.

const W = 960, H = 540, GROUND = 430;
let BASTION_X = 110;     // front edge of the player's castle (Greenvale's painted castle moves it)
let KEEP_X = 830;        // front edge of the enemy base (moves with the field width)
let FIELD_W = W;         // battlefield width; grows every level and the camera scrolls
const fieldWidth = L => Math.min(2400, Math.round(W + 58 * (L - 1)));
const BALLISTA = { x: 72, y: 222 };
// Where a fired bolt starts, for an aim angle. The painted Greenvale ballista replaces this.
let ballistaMuzzle = a => ({ x: BALLISTA.x + Math.cos(a) * 30, y: BALLISTA.y + Math.sin(a) * 30 });
const MAX_LEVEL = 60;
const SQUAD_SIZE = 10;

// Six worlds of ten levels. detail (1..6) drives how much shading/effects the art gets.
const WORLDS = [
  { id: 'greenvale', name: 'Greenvale',     detail: 1, orb: '#5ee7ff', ui: '#3b82f6' },
  { id: 'neon',      name: 'Neon Frontier', detail: 2, orb: '#38f6ff', ui: '#38f6ff' },
  { id: 'blossom',   name: 'Blossom Wilds', detail: 3, orb: '#7ff3ff', ui: '#ff8fc8' },
  { id: 'marsh',     name: 'Sunken Marsh',  detail: 4, orb: '#6ff7ff', ui: '#5fd38a' },
  { id: 'forge',     name: 'Forge Abyss',   detail: 5, orb: '#ffb23d', ui: '#ff7a2f' },
  { id: 'rift',      name: 'Eldritch Rift', detail: 6, orb: '#d86bff', ui: '#b44bff' },
];
const worldOf = level => WORLDS[Math.min(WORLDS.length - 1, Math.floor((level - 1) / 10))];
const worldIndex = level => Math.min(WORLDS.length - 1, Math.floor((level - 1) / 10));

const ROLES = {
  dmg: { name: 'Damage',  color: '#ff5a5a' },
  def: { name: 'Defense', color: '#5aa0ff' },
  ctl: { name: 'Control', color: '#b76bff' },
  rng: { name: 'Ranged',  color: '#ffc93d' },
  sup: { name: 'Support', color: '#5fe08a' },
};

// Troops. unlock = level at which the troop becomes available.
// Optional effects: armor (damage taken -x), thorns (reflect x of melee damage), knock (px pushback),
// slow [factor, seconds], stun (seconds), splash (radius), pierce (targets), heal (hp per cast, healer),
// ward (armor bonus given to allies for 3s), proj (projectile kind for ranged), big (size), move (gait).
const TROOPS = [
  // Greenvale
  { id: 'swordsman',  w: 0, unlock: 1,  name: 'Hatchet Recruit', role: 'dmg', cost: 30,  cd: 1.2, hp: 60,   dmg: 11,  range: 20,  atk: 0.8, speed: 46, move: 'jog' },
  { id: 'shield',     w: 0, unlock: 5,  name: 'Barrel Knight',   role: 'def', cost: 45,  cd: 2.5, hp: 150,  dmg: 5,   range: 18,  atk: 1.2, speed: 36, move: 'march', armor: 0.3 },
  { id: 'archer',     w: 0, unlock: 9,  name: 'Pebble Catapult', role: 'rng', cost: 65,  cd: 3,   hp: 40,   dmg: 10,  range: 190, atk: 1.6, speed: 34, move: 'march', proj: 'stone', splash: 36 },
  // Neon Frontier
  { id: 'lancer',     w: 1, unlock: 11, name: 'Hover Lancer',   role: 'ctl', cost: 70,  cd: 3,   hp: 110,  dmg: 16,  range: 44,  atk: 1.1, speed: 42, move: 'glide', knock: 24 },
  { id: 'medic',      w: 1, unlock: 15, name: 'Drone Medic',    role: 'sup', cost: 90,  cd: 5,   hp: 70,   dmg: 5,   range: 20,  atk: 1.2, speed: 40, move: 'jog', heal: 16, healRange: 100 },
  { id: 'sniper',     w: 1, unlock: 19, name: 'Rail Strider',   role: 'rng', cost: 115, cd: 5,   hp: 50,   dmg: 34,  range: 280, atk: 2.4, speed: 36, move: 'jog', proj: 'rail', pierce: 3 },
  // Blossom Wilds
  { id: 'thorn',      w: 2, unlock: 21, name: 'Thornguard',     role: 'def', cost: 110, cd: 4,   hp: 330,  dmg: 14,  range: 20,  atk: 1.2, speed: 32, move: 'march', armor: 0.35, thorns: 0.35 },
  { id: 'witch',      w: 2, unlock: 25, name: 'Spore Witch',    role: 'ctl', cost: 120, cd: 5,   hp: 80,   dmg: 12,  range: 130, atk: 1.6, speed: 38, move: 'glide', proj: 'spore', splash: 55, slow: [0.5, 2.5] },
  { id: 'berserker',  w: 2, unlock: 29, name: 'Wild Berserker', role: 'dmg', cost: 130, cd: 4,   hp: 190,  dmg: 36,  range: 22,  atk: 0.7, speed: 54, move: 'dash' },
  // Sunken Marsh
  { id: 'warden',     w: 3, unlock: 31, name: 'Bolt Warden',    role: 'rng', cost: 150, cd: 5,   hp: 110,  dmg: 34,  range: 220, atk: 1.3, speed: 38, move: 'march', proj: 'quarrel', pierce: 2 },
  { id: 'priest',     w: 3, unlock: 35, name: 'Lantern Priest', role: 'sup', cost: 170, cd: 7,   hp: 130,  dmg: 8,   range: 22,  atk: 1.4, speed: 36, move: 'march', heal: 40, healRange: 120 },
  { id: 'paladin',    w: 3, unlock: 39, name: 'Mire Paladin',   role: 'def', cost: 200, cd: 7,   hp: 700,  dmg: 32,  range: 24,  atk: 1.4, speed: 28, move: 'stomp', armor: 0.4, big: 1.2 },
  // Forge Abyss
  { id: 'gunner',     w: 4, unlock: 41, name: 'Blast Gunner',   role: 'rng', cost: 210, cd: 6,   hp: 160,  dmg: 48,  range: 160, atk: 1.8, speed: 36, move: 'march', proj: 'shell', splash: 50 },
  { id: 'monk',       w: 4, unlock: 45, name: 'Flame Monk',     role: 'ctl', cost: 220, cd: 6,   hp: 300,  dmg: 34,  range: 26,  atk: 0.9, speed: 46, move: 'dash', stun: 0.7 },
  { id: 'colossus',   w: 4, unlock: 49, name: 'Iron Colossus',  role: 'def', cost: 330, cd: 10,  hp: 1500, dmg: 60,  range: 32,  atk: 1.8, speed: 22, move: 'stomp', armor: 0.45, big: 1.6 },
  // Eldritch Rift
  { id: 'templar',    w: 5, unlock: 51, name: 'Void Templar',   role: 'dmg', cost: 300, cd: 6,   hp: 650,  dmg: 110, range: 30,  atk: 1.0, speed: 40, move: 'march' },
  { id: 'seer',       w: 5, unlock: 55, name: 'Seer',           role: 'sup', cost: 320, cd: 9,   hp: 260,  dmg: 14,  range: 24,  atk: 1.4, speed: 36, move: 'glide', heal: 90, healRange: 140, ward: 0.3 },
  { id: 'riftwalker', w: 5, unlock: 59, name: 'Rift Walker',    role: 'ctl', cost: 380, cd: 10,  hp: 900,  dmg: 85,  range: 64,  atk: 1.6, speed: 34, move: 'glide', knock: 30, slow: [0.55, 2], big: 1.35 },
];
const TROOP_BY_ID = Object.fromEntries(TROOPS.map(t => [t.id, t]));

// Enemies, 4 per world. tier: reg | elite | boss. look picks the drawing.
// Stats are level-1 baselines; every enemy scales with the level it appears in.
const ENEMIES = [
  { id: 'gnasher',  w: 0, tier: 'reg',   name: 'Gnasher',        look: 'pup',      hp: 40,  dmg: 8,  range: 16,  atk: 0.9, speed: 54, reward: 7,  move: 'scuttle', color: '#7a4fc9' },
  { id: 'beetle',   w: 0, tier: 'reg',   name: 'Stone Beetle',   look: 'beetle',   hp: 110, dmg: 9,  range: 16,  atk: 1.2, speed: 28, reward: 12, move: 'march', color: '#6d6a8a', armor: 0.3 },
  { id: 'ogre',     w: 0, tier: 'elite', name: 'Spiked Ogre',    look: 'brute',    hp: 360, dmg: 26, range: 24,  atk: 1.6, speed: 26, reward: 40, move: 'stomp', color: '#7a4fc9', size: 1.45 },
  { id: 'oldhorn',  w: 0, tier: 'boss',  name: 'Old Horn',       look: 'brute',    hp: 1150, dmg: 36, range: 30, atk: 1.9, speed: 18, reward: 200, move: 'stomp', color: '#5b34a8', size: 2.1, crown: true },

  { id: 'skitter',  w: 1, tier: 'reg',   name: 'Skitterling',    look: 'skitter',  hp: 45,  dmg: 9,  range: 16,  atk: 0.9, speed: 52, reward: 8,  move: 'scuttle', color: '#ff3b5c' },
  { id: 'eye',      w: 1, tier: 'reg',   name: 'Spore Eye',      look: 'eye',      hp: 55,  dmg: 11, range: 165, atk: 1.6, speed: 38, reward: 14, move: 'float', color: '#ff4fd8', ranged: 'acid' },
  { id: 'behemoth', w: 1, tier: 'elite', name: 'Behemoth',       look: 'behemoth', hp: 420, dmg: 30, range: 30,  atk: 1.8, speed: 22, reward: 45, move: 'stomp', color: '#ff2a2a', size: 1.6 },
  { id: 'overmaw',  w: 1, tier: 'boss',  name: 'The Overmaw',    look: 'maw',      hp: 1600, dmg: 52, range: 36, atk: 2.0, speed: 18, reward: 200, move: 'float', color: '#ff1f6b', size: 2.2 },

  { id: 'slime',    w: 2, tier: 'reg',   name: 'Jelly Slime',    look: 'slime',    hp: 130, dmg: 10, range: 16,  atk: 1.1, speed: 30, reward: 10, move: 'hop', color: '#ff7ab8' },
  { id: 'grumpcap', w: 2, tier: 'reg',   name: 'Grumpcap',       look: 'shroom',   hp: 60,  dmg: 11, range: 150, atk: 1.7, speed: 34, reward: 14, move: 'march', color: '#e8455a', ranged: 'puff' },
  { id: 'mossgiant',w: 2, tier: 'elite', name: 'Moss Giant',     look: 'brute',    hp: 460, dmg: 28, range: 28,  atk: 1.8, speed: 22, reward: 45, move: 'stomp', color: '#5c7a3a', size: 1.6, moss: true },
  { id: 'hivequeen',w: 2, tier: 'boss',  name: 'Hive Queen',     look: 'flyer',    hp: 1500, dmg: 22, range: 170, atk: 0.8, speed: 20, reward: 220, move: 'float', color: '#ffc23d', size: 2.0, ranged: 'sting' },

  { id: 'rotling',  w: 3, tier: 'reg',   name: 'Rotling',        look: 'ghoul',    hp: 60,  dmg: 12, range: 16,  atk: 0.8, speed: 56, reward: 10, move: 'scuttle', color: '#6d8f6a' },
  { id: 'capghoul', w: 3, tier: 'reg',   name: 'Capghoul',       look: 'ghoul',    hp: 70,  dmg: 12, range: 150, atk: 1.6, speed: 34, reward: 15, move: 'march', color: '#8a9c7a', cap: true, ranged: 'puff' },
  { id: 'shardback',w: 3, tier: 'elite', name: 'Shardback',      look: 'brute',    hp: 520, dmg: 32, range: 28,  atk: 1.8, speed: 22, reward: 50, move: 'stomp', color: '#4f6b58', size: 1.65, crystals: '#4ff0c0' },
  { id: 'drowned',  w: 3, tier: 'boss',  name: 'The Drowned King', look: 'ghoul',  hp: 1700, dmg: 55, range: 34, atk: 1.8, speed: 18, reward: 230, move: 'march', color: '#3f6a6a', size: 2.2, crown: true },

  { id: 'hound',    w: 4, tier: 'reg',   name: 'Cinder Hound',   look: 'pup',      hp: 70,  dmg: 13, range: 16,  atk: 0.8, speed: 58, reward: 11, move: 'scuttle', color: '#5a2a24', fire: true },
  { id: 'slag',     w: 4, tier: 'reg',   name: 'Slag Ghoul',     look: 'ghoul',    hp: 100, dmg: 15, range: 18,  atk: 1.0, speed: 40, reward: 13, move: 'march', color: '#6a4a44', blade: true },
  { id: 'magma',    w: 4, tier: 'elite', name: 'Magma Brute',    look: 'brute',    hp: 560, dmg: 34, range: 28,  atk: 1.8, speed: 22, reward: 55, move: 'stomp', color: '#5a2f2a', size: 1.65, fire: true },
  { id: 'furnace',  w: 4, tier: 'boss',  name: 'Furnace Behemoth', look: 'behemoth', hp: 1900, dmg: 58, range: 36, atk: 2.0, speed: 16, reward: 240, move: 'stomp', color: '#ff6a1f', size: 2.3, fire: true },

  { id: 'crawler',  w: 5, tier: 'reg',   name: 'Rift Crawler',   look: 'skitter',  hp: 80,  dmg: 14, range: 16,  atk: 0.8, speed: 54, reward: 12, move: 'scuttle', color: '#c06bff', tentacles: true },
  { id: 'ghast',    w: 5, tier: 'reg',   name: 'Ghast Stalker',  look: 'ghoul',    hp: 110, dmg: 16, range: 18,  atk: 0.9, speed: 46, reward: 14, move: 'march', color: '#9a7ab8', eyes: 3 },
  { id: 'manyeyes', w: 5, tier: 'elite', name: 'Many-Eyed Horror', look: 'horror', hp: 480, dmg: 26, range: 170, atk: 1.6, speed: 20, reward: 60, move: 'float', color: '#d86bff', size: 1.5, ranged: 'void' },
  { id: 'eldermaw', w: 5, tier: 'boss',  name: 'The Elder Maw',  look: 'horror',   hp: 2000, dmg: 60, range: 40, atk: 2.0, speed: 16, reward: 260, move: 'float', color: '#ff3bd0', size: 2.4, maw: true },
];
const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map(e => [e.id, e]));

// Speed multiplier over a stride; each averages about 1 so balance is unchanged.
function moveFactor(move, p) {
  if (move === 'dash') return Math.max(0, Math.sin(p * 0.5)) * Math.PI;
  if (move === 'stomp') return 0.3 + Math.max(0, Math.sin(p * 0.6)) * 2.2;
  if (move === 'scuttle') return 1 + 0.45 * Math.sin(p * 2);
  if (move === 'hop') return Math.max(0, Math.sin(p * 0.7)) * Math.PI;
  return 1;
}

// Level scaling
// later worlds ramp up faster so newer, stronger troops stay necessary
const levelScale = L => 1 + (L - 1) * 0.22 + Math.pow(Math.max(0, L - 20), 1.5) * 0.1;
const incomeScale = L => 1 + (L - 1) * 0.09;

const SPELLS = [
  { id: 'rain',  name: 'Sky Barrage', mana: 40, key: 'Q', desc: 'Cannon fire rains on the enemy front line' },
  { id: 'freeze',name: 'Time Snare',  mana: 30, key: 'W', desc: 'Slows every enemy for a few seconds' },
  { id: 'mend',  name: 'Restore',     mana: 50, key: 'E', desc: 'Repairs your castle' },
];

// Upgrades bought with cores between levels.
const UPGRADES = [
  { id: 'boltDmg',  name: 'Overcharge',       max: 10, base: 2, desc: l => `Cannon damage +${l * 25}%` },
  { id: 'multi',    name: 'Split barrel',     max: 3,  base: 6, desc: l => `${l + 1} orb${l ? 's' : ''} per shot` },
  { id: 'reload',   name: 'Rapid cycler',     max: 6,  base: 3, desc: l => `Reload -${l * 12}%` },
  { id: 'pierce',   name: 'Phase rounds',     max: 4,  base: 4, desc: l => `Orbs pass through ${l + 1} foe${l ? 's' : ''}` },
  { id: 'wall',     name: 'Shield plating',   max: 10, base: 2, desc: l => `Castle HP +${l * 20}%` },
  { id: 'goldRate', name: 'Credit miner',     max: 8,  base: 2, desc: l => `Credit income +${l * 15}%` },
  { id: 'ink',      name: 'Power cell',       max: 8,  base: 2, desc: l => `Energy max +${l * 15}, regen +${l * 10}%` },
  { id: 'train',    name: 'Combat training',  max: 15, base: 3, desc: l => `Troops HP and damage +${l * 12}%` },
  { id: 'rain',     name: 'Sky Barrage',      max: 5,  base: 4, desc: l => l ? `Ability level ${l}` : 'Unlock Sky Barrage' },
  { id: 'freeze',   name: 'Time Snare',       max: 5,  base: 4, desc: l => l ? `Ability level ${l}` : 'Unlock Time Snare' },
  { id: 'mend',     name: 'Restore',          max: 5,  base: 5, desc: l => l ? `Ability level ${l}` : 'Unlock Restore' },
];

function upgradeCost(u, level) { return u.base + level * Math.ceil(u.base * 0.8); }
