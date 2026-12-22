# Neon Rampart: progression design

This file covers how the game grows over 60 levels. Everything in it (names, characters, art) is original to this game.

## Worlds

There are six worlds with 10 levels each. The art gets more detailed in each world: flat cartoon first, then neon, then soft painted, and finally heavily shaded with particles and glow.

| # | Levels | World | Look | Your castle | Enemy base |
|---|--------|-------|------|-------------|------------|
| 1 | 1-10 | Greenvale | Flat cartoon: blue sky, green hills, grass and dirt | Grey stone keep with blue crown banners | Purple spiked fort with red crystals and horns |
| 2 | 11-20 | Neon Frontier | Night sci-fi: planet in the sky, pipe skyline, metal floor with neon strips | Steel tower with cyan lights | Magenta horned spire |
| 3 | 21-30 | Blossom Wilds | Bright fantasy: cherry trees, waterfalls, floating isles, rainbow | Blue-roof fairy tower | Giant mushroom house with a portal door |
| 4 | 31-40 | Sunken Marsh | Gloomy swamp: ruined aqueducts, red moon, mossy stone bridge, water | Mossy keep with rose banners and lanterns | Vine-wrapped crystal shrine with a green gate |
| 5 | 41-50 | Forge Abyss | Industrial hellscape: smokestacks, lavafalls, gears, iron bridge | Riveted gear fortress | Spiked iron citadel with braziers |
| 6 | 51-60 | Eldritch Rift | Cosmic horror: purple vortex sky, floating ruins, tentacles | Tentacle-gripped bone tower with eye banners | Many-eyed fanged maw nest |

## Troops (18): you unlock 3 per world, at its 1st, 5th and 9th level

Troops come in many body types (foot soldiers, riders, vehicles, mechs, casters and crews). Painted sprites live in `neon-rampart/img/troops/`; troops without a sprite yet use code-drawn art.

| World | Lvl 1 | Lvl 5 | Lvl 9 |
|-------|-------|-------|-------|
| Greenvale | Hatchet Recruit (Damage) | Barrel Knight (Defense) | Pebble Catapult (Ranged: splash) |
| Neon Frontier | Hover Lancer (Control: knockback) | Drone Medic (Support: heals) | Rail Strider (Ranged: piercing) |
| Blossom Wilds | Thornguard (Defense: reflects damage) | Spore Witch (Control: slowing splash) | Wild Berserker (Damage: fast) |
| Sunken Marsh | Bolt Warden (Ranged: piercing) | Lantern Priest (Support: big heals) | Mire Paladin (Defense: heavy armor) |
| Forge Abyss | Blast Gunner (Ranged: splash) | Flame Monk (Control: stun) | Iron Colossus (Defense: giant tank) |
| Eldritch Rift | Void Templar (Damage: huge hits) | Seer (Support: heals and wards allies) | Rift Walker (Control: long reach, knockback and slow) |

**Roles:** Damage hits hard. Defense has lots of HP and armor. Control slows, stuns or knocks enemies back. Ranged attacks from behind. Support heals or protects allies and hangs back behind the front line.

**Squad:** before each battle you pick up to 10 unlocked troops. Pick from any world, and keep a balance of roles. They map to keys 1-0.

## Enemies (24): 4 per world (2 regular, 1 elite, 1 boss)

| World | Regular | Regular | Elite (from level 5) | Boss (level 10) |
|-------|---------|---------|-------|------|
| Greenvale | Gnasher (pup) | Stone Beetle (armored) | Spiked Ogre | Old Horn (crystal-club ogre chief) |
| Neon Frontier | Skitterling (bug) | Spore Eye (ranged) | Behemoth | The Overmaw |
| Blossom Wilds | Jelly Slime | Grumpcap (ranged spores) | Moss Giant | Hive Queen (flying, stinger barrage) |
| Sunken Marsh | Rotling (fast ghoul) | Capghoul (ranged) | Shardback (crystal hulk) | The Drowned King |
| Forge Abyss | Cinder Hound (fast) | Slag Ghoul (blade) | Magma Brute | Furnace Behemoth |
| Eldritch Rift | Rift Crawler | Ghast Stalker | Many-Eyed Horror (ranged) | The Elder Maw |

Enemies from earlier worlds keep showing up in later levels, and they scale to the current level.

## Scaling
- Enemy HP and damage grow by 25% of base per level, so level 60 is about 15x level 1.
- Each new world's troops are much stronger and cost more. The Combat software upgrade boosts every troop.
- Credit income and kill rewards grow with the level.
