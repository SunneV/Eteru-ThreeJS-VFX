// Core catalogs for Eteru Survival: heroes, stages, weapons, passives,
// chests, pickup categories, enemies and Graveyard wave progression.

import {HEROES} from './heroes/catalog.js'
export {HEROES}
export {FORGE} from './forge.js'

export const DASH_HOLD=.13
export const DASH_LEVELS=[
  {name:'Dash',distance:3.85,duration:0.215,invulnerable:0.32,transfer:0,accent:'#71ffd5',
    description:'Rush forward. Enemies and walls stop your dash.'},
  {name:'Blink',distance:6.25,duration:0.18,invulnerable:0.39,transfer:.45,accent:'#be94ff',
    description:'Blink through enemies. A wall stops you on the near side.'},
  {name:'Rift Gate',distance:8.25,duration:0.37,invulnerable:0.58,transfer:.5,gate:true,accent:'#939bff',
    description:'Teleport through enemies and walls. Aim for open ground on the far side.'}
]
export const ELEMENTS={
  fire:{id:'fire',name:'Ember Path',accent:'#ff8d49',damage:1.35,description:'Set enemies alight for 3 seconds, even after they leave the trail.'},
  ice:{id:'ice',name:'Frost Path',accent:'#69e6ff',damage:0.74,description:'Chill on contact. Freeze on a second hit. Heavy foes slow by up to 50%.'},
  earth:{id:'earth',name:'Stone Path',accent:'#e3c677',damage:0.88,description:'Raise jagged stones and stagger enemies.'}
}

export const STAGES=[
  {
    id:'graveyard',
    name:'Graveyard',
    chapter:'I',rift:['#071239','#2699ba','#ffe2a6'],
    subtitle:'Dusk Soul Meadow',
    unlocked:true,
    image:'./assets/stills/survival/stage-graveyard.png',
    bossImage:'./assets/stills/survival/boss-count.png',
    bossName:'Crimson Wing Count',
    wave1Preview:['Mist Bat','Ash Zombie'],
    coinBonus:1.0,
    summary:'Break through the mist and defeat the Crimson Wing Count.'
  },
  {
    id:'glacier',
    name:'Glacier Bastion',
    chapter:'II',rift:['#091c49','#3087eb','#afffff'],
    subtitle:'Frozen Citadel',
    unlocked:false,
    comingSoon:true,
    image:'./assets/stills/survival/stage-glacier.png',
    bossName:'Crystal Blizzard Queen',
    summary:'Frozen stronghold overrun by frostbound sentinels.'
  },
  {
    id:'eclipse',
    name:'Eclipse Sanctum',
    chapter:'III',rift:['#210b38','#922de8','#ffd5ad'],
    subtitle:'Sanctum of the Eclipse',
    unlocked:false,
    comingSoon:true,
    image:'./assets/stills/survival/stage-eclipse.png',
    bossName:'Lord of the Eclipse',
    summary:'Astral altar bombarded by meteors and elite hosts.'
  }
]

export const MAX_WEAPON_SLOTS=6
export const MAX_PASSIVE_SLOTS=6

export const GUARD_MODS={
  repair:{name:'Quick Mend',description:'Rebuild each missing Aegis hit faster.',amount:.16},
  repulse:{name:'Repulsor',description:'Widen the blast when a shell breaks and push the horde further back.',amount:.47},
  reprisal:{name:'Reprisal',description:'Increase Aegis counter damage and the power of reflected shots.',amount:.26}
}

export const SHIELD_LEVELS=[
  {layers:1,integrity:2,pushback:1.75,cooldown:6.4,radius:2.08},
  {layers:1,integrity:3,pushback:1.90,cooldown:6.0,radius:2.16},
  {layers:1,integrity:4,pushback:2.05,cooldown:5.7,radius:2.24},
  {layers:1,integrity:5,pushback:2.15,cooldown:5.4,radius:2.32},
  {layers:2,integrity:3,pushback:2.30,cooldown:5.2,radius:2.55},
  {layers:2,integrity:4,pushback:2.40,cooldown:5.0,radius:2.62},
  {layers:3,integrity:3,pushback:2.55,cooldown:4.7,radius:2.86},
  {layers:4,integrity:3,pushback:2.75,cooldown:4.3,radius:3.12}
]

export const ULTIMATES={
  angel:{id:'angel',name:'Angel Strike',accent:'#ffdc8c',radius:8.6,charge:1,
    description:'Soar on radiant wings. Dive at the nearest enemy and restore your guard.'},
  meteors:{id:'meteors',name:'Meteor Rain',accent:'#ff8854',radius:9.6,charge:0.87,
    description:'A storm of fire clears the widest circle and scorches the earth.'},
  gravity:{id:'gravity',name:'Gravity Hammer',accent:'#c19aff',radius:8.95,charge:.91,
    description:'Draw in unguarded foes. Slam a dark sphere into the earth and blast them outwards.'},
  pillar:{id:'pillar',name:'Dawn Pillar',accent:'#8cefff',radius:7.6,charge:1.24,
    description:'Light tears through the ground. Charges faster and restores a dash.'}
}
export const MAX_ULTIMATE_LEVEL=5

export const EVOLUTIONS={
  slash:{name:'Eclipse Cleaver',partner:'iron_band',level:5,description:'One extra cut, a wider arc and a final shockwave.'},
  shield_parry:{name:'Mirror Citadel',partner:'warden_plate',level:3,description:'Every block sends a damaging ring through the horde.'},
  orb:{name:'Solar Flare',partner:'crimson_candelabra',level:3,description:'Each fireball ignites its blast zone and detonates twice.'},
  bolt:{name:'Starfall',partner:'soul_magnet',level:3,description:'A larger fan of arrows pierces two extra targets.'},
  needles:{name:'North Star',partner:'scholar_crown',level:3,description:'Lock on to five targets and send an extra shard at each.'},
  orbit:{name:'Twin Moons',partner:'silver_wings',level:3,description:'An inner ring of violet shuriken spins against the outer ring.'},
  aura:{name:'Midnight Harvest',partner:'vital_heart',level:3,description:'Reap twice and steal life from the fourth hit.'},
  lightning:{name:'Chain Storm',partner:'quick_tome',level:3,description:'Each bolt jumps to nearby enemies.'},
  beam:{name:'Tidal Helix',partner:'silver_wings',level:4,description:'Intertwined beams draw enemies into the current.'},
  wave:{name:'Moon Fracture',partner:'iron_band',level:4,description:'Every crescent crosses its twin and shatters on impact.'},
  furrows:{name:'Glacial Fault',partner:'silver_wings',level:4,description:'Each fork sends one last crescent to a fresh target.'},
  amber:{name:'Amber Bloom',partner:'gilded_mask',level:4,description:'The slowing pools burst into a second wave of amber shards.'},
  moon_crown:{name:'Regal Eclipse',partner:'scholar_crown',level:4,description:'Pull enemies into a crown. Every third hit on the same foe adds a lunar blast.'},
  moonstep:{name:'Midnight Hunt',partner:'quick_tome',level:4,description:'One extra echo. Repeat hits deal double damage and stun longer.'},
  meteor:{name:'Rupture',partner:'lucky_clover',level:3,description:'Each crater erupts a second time with a wider blast.'}
}

export const WEAPONS={
  slash:{
    id:'slash',
    name:'Eteru Slash',
    icon:'⚔',
    accent:'#ff5c52',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:3,
    baseCooldown:1.26,
    baseRange:3.6,
    maxRange:9.0,
    baseAngleDeg:60,
    maxAngleDeg:360,
    baseArc:Math.PI/3,
    baseStrikes:1,
    description:'Cut a crescent through the enemies in front of you.'
  },
  shield_parry:{
    id:'shield_parry',
    name:'Aegis Hex Shield',
    icon:'🛡',
    accent:'#5ce4ff',
    slotType:'weapon',
    maxLevel:SHIELD_LEVELS.length,
    baseDamage:4,
    description:'Reflect shots and regrow charges. A second shell forms at level 5.'
  },
  orb:{
    id:'orb', name:'Fire Orb', accent:'#ff893a', slotType:'weapon',
    maxLevel:8, baseDamage:5, baseCooldown:2.15, baseRange:13,
    description:'Launch a fireball that explodes on the first enemy or barrier.'
  },
  needles:{
    id:'needles',name:'Shard Halo',accent:'#7ee6ff',slotType:'weapon',
    maxLevel:6,baseDamage:2.5,baseCooldown:2.08,baseRange:12,
    description:'Raise crystal needles overhead and scatter them. Upgrade to lock on to nearby targets.'
  },
  orbit:{
    id:'orbit',
    name:'Aether Shuriken',
    icon:'✦',
    accent:'#6ee7ff',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:2,
    baseCooldown:0.15,
    baseRange:2.75,
    description:'Spinning stars slice nearby enemies and draw spirals through the mist.'
  },
  aura:{
    id:'aura',
    name:'Soul Scythe',
    icon:'aura',
    accent:'#d398ff',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:2.24,
    baseCooldown:1.57,
    baseRange:3.26,
    description:'Swing a full circle, knocking enemies aside. Walls stop the blade.'
  },
  bolt:{
    id:'bolt',
    name:'Magic Arrow',
    icon:'bolt',
    accent:'#5ce4ff',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:1.5,
    baseCooldown:1.45,
    baseRange:17.0,
    description:'Guide arrows in an arc toward the nearest enemy. Pierce to seek another target.'
  },
  lightning:{
    id:'lightning',
    name:'Storm Spire',
    icon:'⚡',
    accent:'#9be8ff',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:7,
    baseCooldown:3.4,
    baseRange:13.0,
    description:'Strike nearby targets with lightning. Each bolt arcs to a neighbour.'
  },
  beam:{
    id:'beam',name:'Tidal Ray',accent:'#75efda',slotType:'weapon',
    maxLevel:6,baseDamage:2,baseCooldown:3.18,baseRange:11,
    description:'Channel a piercing ray. At level 3 each hit sends a pulse along the beam.'
  },
  wave:{
    id:'wave',name:'Moon Edge',accent:'#e598ff',slotType:'weapon',
    maxLevel:6,baseDamage:4,baseCooldown:2.6,baseRange:10.4,
    description:'Fire a travelling crescent that cuts every enemy in its path.'
  },
  furrows:{
    id:'furrows',name:'Crescent Furrows',accent:'#55e8ff',slotType:'weapon',
    maxLevel:6,baseDamage:4.7,baseCooldown:2.86,baseRange:10.4,
    description:'Carve a trench. On impact, two more blades hunt different nearby foes.'
  },
  amber:{
    id:'amber',name:'Amber Rain',accent:'#ffbd4e',slotType:'weapon',
    maxLevel:6,baseDamage:2.45,baseCooldown:3.85,baseRange:11.5,
    description:'Rain golden shards across the horde. Sticky pools slow pursuers.'
  },
  moon_crown:{
    id:'moon_crown',name:'Moon Crown',accent:'#cb83ff',slotType:'weapon',
    maxLevel:6,baseDamage:1.65,baseCooldown:3.08,baseRange:12.5,
    description:'Crown a foe and pull others in. Each jewel hits harder. The last crushes the crowd.'
  },
  moonstep:{
    id:'moonstep',name:'Moonstep',accent:'#80beff',slotType:'weapon',
    maxLevel:6,baseDamage:2.78,baseCooldown:2.88,baseRange:12,
    description:'A phantom follows your shot. Dash before it fires to loose a bonus arrow.'
  },
  meteor:{
    id:'meteor',
    name:'Cinder Meteor',
    icon:'☄',
    accent:'#ff8c3a',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:12,
    baseCooldown:5.0,
    baseRange:14.0,
    description:'Call down a blazing meteor after a short warning.'
  }
}

export const UPGRADE_TIERS={
  common:{id:'common',rank:0,label:'Common',mult:1.0,color:'#9db2c8',glow:'rgba(157,178,200,0.22)'},
  uncommon:{id:'uncommon',rank:1,label:'Uncommon',mult:1.35,color:'#52e69c',glow:'rgba(82,230,156,0.25)'},
  rare:{id:'rare',rank:2,label:'Rare',mult:1.75,color:'#52c8ff',glow:'rgba(82,200,255,0.28)'},
  epic:{id:'epic',rank:3,label:'Epic',mult:2.25,color:'#c87eff',glow:'rgba(200,126,255,0.32)'},
  legendary:{id:'legendary',rank:4,label:'Legendary',mult:3.0,color:'#ffd452',glow:'rgba(255,212,82,0.38)'}
}

export const SLASH_UPGRADES={
  slash_angle:{
    id:'slash_angle',
    category:'param',
    name:'Eteru Slash · Wide Arc',
    icon:'🌙',
    accent:'#ff9852',
    baseVal:24,
    unit:'°',
    statKey:'angleDeg',
    maxCap:300,
    weight:28,
    summary:'Widens the crescent arc angle in front of you.'
  },
  slash_range:{
    id:'slash_range',
    category:'param',
    name:'Eteru Slash · Crescent Reach',
    icon:'➶',
    accent:'#ff7552',
    baseVal:0.80,
    unit:'m',
    statKey:'rangeBonus',
    maxCap:5.4,
    weight:28,
    summary:'Extends slash distance farther through the mist.'
  },
  slash_size:{
    id:'slash_size',
    category:'param',
    name:'Eteru Slash · Heavy Crescent',
    icon:'⚔',
    accent:'#ff5c52',
    baseVal:0.16,
    dmgVal:0.18,
    statKey:'sizeMult',
    weight:26,
    summary:'Thickens the crescent blade and increases slash damage.'
  },
  slash_speed:{
    id:'slash_speed',
    category:'param',
    name:'Eteru Slash · Swift Tempo',
    icon:'⚡',
    accent:'#6ee7ff',
    baseVal:0.14,
    statKey:'speedMult',
    weight:26,
    summary:'Boosts Eteru Slash attack speed and swing tempo.'
  },
  slash_count:{
    id:'slash_count',
    category:'param',
    name:'Eteru Slash · Flurry Strikes',
    icon:'✦',
    accent:'#ffe06b',
    baseVal:1,
    statKey:'extraStrikes',
    maxCap:5,
    weight:20,
    summary:'Adds sequential crescent strikes per auto-attack cycle.'
  },
  aether_wave:{
    id:'aether_wave',
    category:'trait',
    name:'Property · Aether Wave',
    icon:'🌊',
    accent:'#62e4ff',
    maxRank:3,
    basePower:0.65,
    weight:18,
    summary:'Sends a travelling crescent energy wave forward beyond melee reach.'
  },
  cinder_burn:{
    id:'cinder_burn',
    category:'trait',
    name:'Property · Cinder Burn',
    icon:'🔥',
    accent:'#ff7b3a',
    maxRank:3,
    basePower:1.0,
    weight:18,
    summary:'Ignites slashed foes with burning embers over 3 seconds.'
  },
  frost_edge:{
    id:'frost_edge',
    category:'trait',
    name:'Property · Frost Edge',
    icon:'❄',
    accent:'#7ce8ff',
    maxRank:3,
    basePower:0.35,
    weight:18,
    summary:'Chill foes. Two quick frost hits freeze ordinary enemies.'
  },
  storm_arc:{
    id:'storm_arc',
    category:'trait',
    name:'Property · Storm Arc',
    icon:'⚡',
    accent:'#b4c8ff',
    maxRank:3,
    basePower:1.0,
    weight:16,
    summary:'Chains forked lightning from slashed foes to nearby enemies.'
  },
  vortex_draw:{
    id:'vortex_draw',
    category:'trait',
    name:'Property · Mist Vortex',
    icon:'🌀',
    accent:'#c888ff',
    maxRank:3,
    basePower:1.0,
    weight:16,
    summary:'Swirls enemies inward and carves a vortex cyclone in the mist.'
  },
  soul_siphon:{
    id:'soul_siphon',
    category:'trait',
    name:'Property · Soul Edge',
    icon:'🩸',
    accent:'#ff5878',
    maxRank:3,
    basePower:0.08,
    weight:15,
    summary:'Boosts slash crit chance and restores HP on every few slash kills.'
  }
}

export const PASSIVES={
  iron_band:{
    id:'iron_band',
    name:'Might Band',
    icon:'💪',
    accent:'#ff7562',
    maxLevel:5,
    rarity:'common',
    summary:'+15% Damage / lv',
    perLevel:{might:0.15}
  },
  quick_tome:{
    id:'quick_tome',
    name:'Haste Tome',
    icon:'⏱',
    accent:'#6ee7ff',
    maxLevel:5,
    rarity:'common',
    summary:'+14% Attack Speed / lv',
    perLevel:{attackSpeed:0.14}
  },
  silver_wings:{
    id:'silver_wings',
    name:'Silver Wings',
    icon:'🪽',
    accent:'#8df5c3',
    maxLevel:5,
    rarity:'common',
    summary:'+12% Move Speed / lv, +1 Dash charge at Lv 2 & 4',
    perLevel:{moveSpeedPct:0.12,dashCooldown:-0.22},
    milestones:{2:{dashCharges:1},4:{dashCharges:1}}
  },
  lucky_clover:{
    id:'lucky_clover',
    name:'Fate Clover',
    icon:'🍀',
    accent:'#92f78b',
    maxLevel:5,
    rarity:'uncommon',
    summary:'+15% Luck / lv (better chests, drops & rarity)',
    perLevel:{luck:0.15,critChance:0.025}
  },
  vital_heart:{
    id:'vital_heart',
    name:'Vital Heart',
    icon:'❤',
    accent:'#ff5c7c',
    maxLevel:5,
    rarity:'common',
    summary:'+2 Max HP & +0.08 HP/s regen / lv',
    perLevel:{maxHp:2,hpRegen:0.08}
  },
  warden_plate:{
    id:'warden_plate',
    name:'Warden Plate',
    icon:'⛨',
    accent:'#b7c4dc',
    maxLevel:5,
    rarity:'common',
    summary:'+1 Armor & +15% Knockback / lv',
    perLevel:{armor:1,knockback:0.15}
  },
  soul_magnet:{
    id:'soul_magnet',
    name:'Soul Magnet',
    icon:'🧲',
    accent:'#79b9ff',
    maxLevel:5,
    rarity:'common',
    summary:'+1.6 m Pickup Range / lv',
    perLevel:{magnet:1.6}
  },
  scholar_crown:{
    id:'scholar_crown',
    name:'Scholar Crown',
    icon:'✧',
    accent:'#b89bff',
    maxLevel:5,
    rarity:'uncommon',
    summary:'+15% XP Growth / lv',
    perLevel:{growth:0.15}
  },
  gilded_mask:{
    id:'gilded_mask',
    name:'Gilded Mask',
    icon:'🪙',
    accent:'#ffd15c',
    maxLevel:5,
    rarity:'uncommon',
    summary:'+25% Coin Greed / lv',
    perLevel:{greed:0.25}
  },
  crimson_candelabra:{
    id:'crimson_candelabra',
    name:'Crimson Lens',
    icon:'◉',
    accent:'#ff9b66',
    maxLevel:5,
    rarity:'uncommon',
    summary:'+12% Area, +6% Crit & +0.20× Crit Mult / lv',
    perLevel:{area:0.12,critChance:0.06,critMult:0.20}
  },
  echo_duplicator:{
    scope:'global',
    id:'echo_duplicator',
    name:'Echo Ring',
    icon:'♊',
    accent:'#ffe885',
    maxLevel:2,
    rarity:'legendary',
    summary:'+1 projectile, strike or blade on compatible attacks and +1 arrow pierce, including future skills.',
    perLevel:{amount:1,pierce:1}
  }
}

export const CHEST_TYPES={
  barrier:{
    id:'barrier',
    name:'Barrier Chest',
    accent:'#52dcff',
    barrierHpBase:9,
    description:'Destroy the energy barrier with attacks first, then walk in for a random boost.'
  },
  gold:{
    id:'gold',
    name:'Gold Chest',
    accent:'#f4c44e',
    costs:[15,25,40,60],
    description:'No barrier — pay coins to roll a Rare+ skill upgrade.'
  },
  elite:{
    id:'elite',
    name:'Elite Trophy Chest',
    accent:'#ff6b57',
    description:'Dropped by large elites and bosses. Rolls 1/3/5 jackpot rewards!'
  }
}

export const PICKUP_CATEGORIES={
  coin:{
    id:'coin',
    label:'Coins (Persistent)',
    items:{
      coin_bronze:{id:'coin_bronze',category:'coin',value:1,color:'#f2bc49',radius:0.24},
      coin_silver:{id:'coin_silver',category:'coin',value:2,color:'#d8e4ff',radius:0.29},
      coin_gold:{id:'coin_gold',category:'coin',value:10,color:'#ffe878',radius:0.35}
    }
  },
  run:{
    id:'run',
    label:'Current Run Drops',
    items:{
      xp_small:{id:'xp_small',category:'run',xp:6,color:'#47d8ff',radius:0.22},
      xp_med:{id:'xp_med',category:'run',xp:18,color:'#9c78ff',radius:0.27},
      xp_large:{id:'xp_large',category:'run',xp:55,color:'#ffcf57',radius:0.34},
      heal_flask:{id:'heal_flask',category:'run',healPct:0.32,color:'#52f09c',radius:0.34},
      magnet_orb:{id:'magnet_orb',category:'run',magnetAll:true,color:'#63c4ff',radius:0.36},
      ultima_seal:{id:'ultima_seal',category:'run',ultima:true,color:'#ff6e52',radius:0.42}
    }
  }
}

export const ENEMIES={
  bat:{
    archetype:'bat',
    name:'Mist Bat',
    tier:1,
    bodyType:'bat',
    hp:2,
    speed:1.46,
    damage:1,
    radius:0.48,
    scale:0.9,
    xp:'xp_small',
    coinChance:0.28,
    coinValue:'coin_bronze',
    bodyColor:'#2b2940',
    eyeColor:'#ff63b3'
  },
  zombie:{
    archetype:'zombie',
    name:'Ash Zombie',
    tier:1,
    bodyType:'pawn',
    hp:5,
    speed:.91,
    damage:1,
    radius:0.52,
    scale:1.0,
    xp:'xp_small',
    coinChance:0.34,
    coinValue:'coin_bronze',
    bodyColor:'#5c696d',
    eyeColor:'#9ef06c'
  },
  slime:{
    archetype:'slime',
    name:'Aether Slime',
    tier:2,
    bodyType:'slime',
    hp:8,
    speed:1.30,
    damage:2,
    radius:0.58,
    scale:1.0,
    splits:true,
    xp:'xp_med',
    coinChance:0.27,
    coinValue:'coin_bronze',
    bodyColor:'#3da6d8',
    eyeColor:'#d6fbff'
  },
  mini_slime:{
    archetype:'mini_slime',
    name:'Mini Slime',
    tier:1,
    bodyType:'slime',
    hp:3,
    speed:1.65,
    damage:1,
    radius:0.36,
    scale:0.62,
    xp:'xp_small',
    coinChance:0.08,
    coinValue:'coin_bronze',
    bodyColor:'#56c5f5',
    eyeColor:'#e8fdff'
  },
  skeleton:{
    archetype:'skeleton',
    name:'Skeleton Sentinel',
    tier:2,
    bodyType:'pawn',
    hp:10,
    speed:1.55,
    damage:2,
    radius:0.54,
    scale:1.06,
    xp:'xp_med',
    coinChance:0.25,
    coinValue:'coin_silver',
    bodyColor:'#d8d8cf',
    eyeColor:'#5cf2ff'
  },
  cultist:{
    archetype:'cultist',
    name:'Mist Cultist',
    tier:3,
    bodyType:'pawn',
    hp:8,
    speed:1.25,
    damage:2,
    radius:0.52,
    scale:1.04,
    ranged:true,
    fireRate:3.8,
    xp:'xp_med',
    coinChance:0.32,
    coinValue:'coin_silver',
    bodyColor:'#3c325e',
    eyeColor:'#d380ff'
  },
  elite_skeleton:{
    archetype:'elite_skeleton',
    name:'Grave Warden',
    tier:4,
    bodyType:'pawn',
    hp:42,
    speed:1.45,
    damage:3,
    radius:0.9,
    scale:1.65,
    isElite:true,
    dropsChest:'elite',
    xp:'xp_large',
    coinChance:1.0,
    coinValue:'coin_gold',
    bodyColor:'#e6dac2',
    eyeColor:'#ff4d3c'
  },
  elite_gargoyle:{
    archetype:'elite_gargoyle',
    name:'Basalt Gargoyle',
    tier:4,
    bodyType:'pawn',
    hp:65,
    speed:1.65,
    damage:3,
    radius:0.96,
    scale:1.78,
    isElite:true,
    dropsChest:'elite',
    xp:'xp_large',
    coinChance:1.0,
    coinValue:'coin_gold',
    bodyColor:'#4b4958',
    eyeColor:'#ff9838'
  },
  elite_oracle:{
    archetype:'elite_oracle',name:'Veil Oracle',tier:4,bodyType:'pawn',hp:95,speed:1.55,
    damage:3,radius:0.86,scale:1.5,isElite:true,dropsChest:'elite',xp:'xp_large',
    coinChance:1,coinValue:'coin_gold',bodyColor:'#49327a',eyeColor:'#f592ff'
  },
  boss_count:{
    archetype:'boss_count',
    name:'Crimson Wing Count',
    tier:5,
    bodyType:'boss',
    hp:2330,
    speed:1.75,
    damage:4,
    radius:1.25,
    scale:2.1,
    isElite:true,
    isBoss:true,
    dropsChest:'elite',
    xp:'xp_large',
    coinChance:1.0,
    coinValue:'coin_gold',
    bodyColor:'#321b30',
    eyeColor:'#ff334d'
  }
}

// The last eight seconds of each movement are a breather to collect spoils.
export const WAVES=[
  {index:1,start:0,end:38,label:'Mist Awakening',spawnInterval:2.55,minAlive:2,maxAlive:7,batch:1,
    pool:['bat','zombie']},
  {index:2,start:38,end:88,label:'Buried Kings',spawnInterval:1.92,minAlive:3,maxAlive:13,batch:2,
    pool:['bat','zombie','slime'],eliteAt:62,eliteType:'elite_skeleton'},
  {index:3,start:88,end:143,label:'Ember March',spawnInterval:1.46,minAlive:6,maxAlive:20,batch:2,
    pool:['zombie','bat','skeleton','cultist','slime'],eliteAt:118,eliteType:'elite_gargoyle'},
  {index:4,start:143,end:200,label:'The Hollow Choir',spawnInterval:1.09,minAlive:9,maxAlive:30,batch:3,
    pool:['bat','cultist','slime','skeleton','zombie'],eliteAt:172,eliteType:'elite_oracle'},
  {index:5,start:200,end:260,label:'Blood Moon',spawnInterval:0.92,minAlive:14,maxAlive:41,batch:3,
    pool:['skeleton','cultist','bat','slime','zombie'],eliteAt:232,eliteType:'elite_skeleton'},
  {index:6,start:260,end:315,label:'Last Vigil',spawnInterval:0.84,minAlive:17,maxAlive:52,batch:4,
    pool:['skeleton','slime','cultist','bat'],eliteAt:288,eliteType:'elite_gargoyle'},
  {index:7,start:315,end:Infinity,label:'Crimson Wing Count',spawnInterval:1.65,minAlive:6,maxAlive:18,batch:2,
    pool:['bat','zombie','skeleton'],bossAt:315,bossType:'boss_count'}
]

export const BARRIER_BOOST_POOL=[
  {id:'might_up',label:'+18% Might (Damage)',icon:'💪',accent:'#ff7562',bonus:{might:0.18}},
  {id:'haste_up',label:'+16% Attack Speed',icon:'⏱',accent:'#6ee7ff',bonus:{attackSpeed:0.16}},
  {id:'speed_up',label:'+14% Move Speed',icon:'🪽',accent:'#8df5c3',bonus:{moveSpeedPct:0.14}},
  {id:'luck_up',label:'+20% Luck',icon:'🍀',accent:'#92f78b',bonus:{luck:0.20}},
  {id:'crit_up',label:'+10% Crit Chance',icon:'◉',accent:'#ff9b66',bonus:{critChance:0.10}},
  {id:'dash_dot',label:'+1 Dash Charge',icon:'●',accent:'#8be8ff',bonus:{dashCharges:1}},
  {id:'magnet_up',label:'+2.0 m Magnet & +15% Greed',icon:'🧲',accent:'#ffd15c',bonus:{magnet:2.0,greed:0.15}},
  {id:'heal_max',label:'+3 Max HP + Full Heal',icon:'❤',accent:'#52f09c',bonus:{maxHp:3},fullHeal:true},
  {id:'unlock_shield',label:'Aegis Hex Shield · Automatic',icon:'🛡',accent:'#f3c65d',grantWeapon:'shield_parry'}
]

export function getHero(id){
  return HEROES.find(h=>h.id===id)||HEROES[0]
}

export function getStage(id){
  return STAGES.find(s=>s.id===id)||STAGES[0]
}

export function playableStage(id){
  const stage=getStage(id)
  return stage.unlocked?stage:STAGES[0]
}

export function waveForTime(seconds){
  for(let i=WAVES.length-1;i>=0;i--){
    if(seconds>=WAVES[i].start)return WAVES[i]
  }
  return WAVES[0]
}

export function xpForNextLevel(level){
  const n=Math.max(0,level-1)
  return Math.round(24+n*6+Math.pow(n,1.64)*3.2)
}
