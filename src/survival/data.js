// Core catalogs for Eteru Survival: heroes, stages, weapons, passives,
// chests, pickup categories, enemies and Graveyard wave progression.

export const HEROES=[
  {
    id:'knight',
    name:'Knight',
    title:'Crimson Knight',
    unlocked:true,
    portrait:'./assets/stills/survival/hero-knight.png',
    startWeapon:'slash',
    weaponName:'Eteru Slash',
    accent:'#e04f47',
    summary:'Starts with cursor-aimed 60° Eteru Slash and 1-charge basic Dash. Parry Shield is unlocked as a skill during the run.',
    tags:['Auto Eteru Slash','Dash ●','No Starting Shield'],
    baseStats:{
      maxHp:10,
      hpRegen:0.04,
      armor:0,
      moveSpeed:3.6,
      might:1.0,
      attackSpeed:1.0,
      area:1.0,
      projSpeed:1.0,
      amount:0,
      critChance:0.08,
      critMult:1.75,
      knockback:1.0,
      pierce:0,
      magnet:3.8,
      growth:1.0,
      greed:1.0,
      luck:0.10,
      dashCharges:1,
      dashCooldown:4.5
    }
  },
  {
    id:'mage',
    name:'Aether Mage',
    title:'Frost Arcanist',
    unlocked:false,
    comingSoon:true,
    portrait:'./assets/stills/survival/hero-mage.png',
    weaponName:'Magic Arrow',
    accent:'#4cd7ff',
    summary:'Piercing frost lances with high area scaling.'
  },
  {
    id:'ranger',
    name:'Wind Ranger',
    title:'Gale Archer',
    unlocked:false,
    comingSoon:true,
    portrait:'./assets/stills/survival/hero-ranger.png',
    weaponName:'Gale Volley',
    accent:'#5ee6a0',
    summary:'High movement speed, multi-shot volleys and strong critical hits.'
  },
  {
    id:'witch',
    name:'Dusk Witch',
    title:'Hex Weaver',
    unlocked:false,
    comingSoon:true,
    portrait:'./assets/stills/survival/hero-witch.png',
    weaponName:'Hex Lantern',
    accent:'#c27eff',
    summary:'Area curses, energy siphon and high starting luck.'
  }
]

export const STAGES=[
  {
    id:'graveyard',
    name:'Graveyard',
    subtitle:'Dusk Soul Meadow',
    unlocked:true,
    image:'./assets/stills/survival/stage-graveyard.png',
    bossImage:'./assets/stills/survival/boss-count.png',
    bossName:'Crimson Wing Count',
    wave1Preview:['Mist Bat','Ash Zombie'],
    coinBonus:1.0,
    summary:'Clean infinite Combat Studio grid with reactive fluid mist tracking every move, swing and dash.'
  },
  {
    id:'glacier',
    name:'Glacier Bastion',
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

export const SHIELD_LEVELS=[
  {level:1,angleDeg:30,maxHits:2,pushback:1.65,duration:3.2,cooldown:7.5,label:'30° Front · 2 Hits'},
  {level:2,angleDeg:60,maxHits:3,pushback:2.05,duration:3.6,cooldown:7.0,label:'60° Front · 3 Hits'},
  {level:3,angleDeg:180,maxHits:4,pushback:2.45,duration:4.0,cooldown:6.5,label:'180° Half-Dome · 4 Hits'},
  {level:4,angleDeg:360,maxHits:5,pushback:2.85,duration:4.5,cooldown:6.0,label:'360° Full Ward · 5 Hits'}
]

export const WEAPONS={
  slash:{
    id:'slash',
    name:'Eteru Slash',
    icon:'⚔',
    accent:'#ff5c52',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:3,
    baseCooldown:1.85,
    baseRange:3.6,
    maxRange:9.0,
    baseAngleDeg:60,
    maxAngleDeg:360,
    baseArc:Math.PI/3,
    baseStrikes:1,
    evolveWith:'iron_band',
    evolvedName:'Eclipse Cleaver',
    description:'60° crescent slash ahead of you. Upgrade Angle, Reach, Size, Speed, Strike Count, or infuse new Aether properties.'
  },
  shield_parry:{
    id:'shield_parry',
    name:'Aegis Hex Shield',
    icon:'🛡',
    accent:'#5ce4ff',
    slotType:'weapon',
    maxLevel:4,
    baseDamage:4,
    baseCooldown:7.5,
    baseRange:4.2,
    description:'RMB directional ward: Lv1 30° (2 hits) → Lv2 60° (3 hits) → Lv3 180° (4 hits) → Lv4 360° (5 hits). Blocks & pushes enemies back.'
  },
  orbit:{
    id:'orbit',
    name:'Aether Blades',
    icon:'✦',
    accent:'#6ee7ff',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:2,
    baseCooldown:0.15,
    baseRange:2.75,
    description:'Spinning cel blades orbit around you, slicing enemies and grass.'
  },
  aura:{
    id:'aura',
    name:'Garlic Pulse',
    icon:'aura',
    accent:'#7ff5c2',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:1.5,
    baseCooldown:1.65,
    baseRange:3.4,
    description:'Charges visibly around you and emits a soft radial pulse wave that damages foes and gently ripples the mist.'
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
    description:'Auto-aim arcane arrows with low damage. Multiple arrows fan out in distinct cones and curve in 3D parabolic arcs onto the nearest enemy.'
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
    description:'Strikes random targets with telegraphed thunderbolts.'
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
    description:'Red ground telegraph followed by a crater blast that erases grass.'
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
    baseVal:12,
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
    baseVal:0.55,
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
    summary:'Chills struck foes, heavily slowing their movement in the mist.'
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
    id:'echo_duplicator',
    name:'Echo Ring',
    icon:'♊',
    accent:'#ffe885',
    maxLevel:2,
    rarity:'rare',
    summary:'+1 Projectile / Slash Echo / Blade + 1 Pierce',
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
      coin_silver:{id:'coin_silver',category:'coin',value:3,color:'#d8e4ff',radius:0.29},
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
    speed:1.75,
    damage:1,
    radius:0.48,
    scale:0.9,
    xp:'xp_small',
    coinChance:0.32,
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
    speed:1.05,
    damage:1,
    radius:0.52,
    scale:1.0,
    xp:'xp_small',
    coinChance:0.40,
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
    coinChance:0.45,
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
    coinChance:0.25,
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
    coinChance:0.48,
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
    coinChance:0.55,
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
  boss_count:{
    archetype:'boss_count',
    name:'Crimson Wing Count',
    tier:5,
    bodyType:'boss',
    hp:160,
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
    bodyColor:'#f0edf6',
    eyeColor:'#ff334d'
  }
}

export const WAVES=[
  {
    index:1,
    start:0,
    end:50,
    label:'Wave 1 · Mist Awakening',
    spawnInterval:3.6,
    minAlive:2,
    maxAlive:5,
    batch:1,
    pool:['bat','zombie']
  },
  {
    index:2,
    start:50,
    end:105,
    label:'Wave 2 · Gathering Fog',
    spawnInterval:2.5,
    minAlive:5,
    maxAlive:9,
    batch:1,
    pool:['bat','zombie','slime'],
    eliteAt:85,
    eliteType:'elite_skeleton'
  },
  {
    index:3,
    start:105,
    end:165,
    label:'Wave 3 · Aether Surge',
    spawnInterval:1.85,
    minAlive:9,
    maxAlive:14,
    batch:1,
    pool:['zombie','slime','skeleton']
  },
  {
    index:4,
    start:165,
    end:230,
    label:'Wave 4 · Dusk March',
    spawnInterval:1.35,
    minAlive:14,
    maxAlive:20,
    batch:2,
    pool:['zombie','slime','skeleton','cultist'],
    eliteAt:200,
    eliteType:'elite_gargoyle'
  },
  {
    index:5,
    start:230,
    end:99999,
    label:'Wave 5 · Crimson Wing Count',
    spawnInterval:0.95,
    minAlive:20,
    maxAlive:28,
    batch:2,
    pool:['bat','zombie','slime','skeleton','cultist'],
    bossAt:240,
    bossType:'boss_count'
  }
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
  {id:'unlock_shield',label:'Aegis Hex Shield [RMB]!',icon:'🛡',accent:'#f3c65d',grantWeapon:'shield_parry'}
]

export function getHero(id){
  return HEROES.find(h=>h.id===id)||HEROES[0]
}

export function getStage(id){
  return STAGES.find(s=>s.id===id)||STAGES[0]
}

export function waveForTime(seconds){
  for(let i=WAVES.length-1;i>=0;i--){
    if(seconds>=WAVES[i].start)return WAVES[i]
  }
  return WAVES[0]
}

export function xpForNextLevel(level){
  return Math.round(14+(level-1)*10+Math.pow(Math.max(0,level-1),1.42)*4.2)
}
