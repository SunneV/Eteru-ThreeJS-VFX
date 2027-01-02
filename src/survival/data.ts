import skillsText from '../i18n/en/survivalSkills.js'
import itemsText from '../i18n/en/survivalItems.js'
import worldText from '../i18n/en/survivalWorld.js'
// Core catalogs for Eteru Survival: heroes, stages, weapons, passives,
// chests, pickup categories, enemies and Graveyard wave progression.

import {HEROES} from './heroes/catalog.js'
export {HEROES}
export {FORGE} from './forge.js'

export const DASH_HOLD=.13
export const DASH_LEVELS=[
  {name:skillsText.dash,distance:3.85,duration:0.215,invulnerable:0.32,transfer:0,accent:'#71ffd5',
    description:skillsText.dashDescription},
  {name:skillsText.blink,distance:6.25,duration:0.18,invulnerable:0.39,transfer:.45,accent:'#be94ff',
    description:skillsText.blinkDescription},
  {name:skillsText.riftGate,distance:8.25,duration:0.37,invulnerable:0.58,transfer:.5,gate:true,accent:'#939bff',
    description:skillsText.riftGateDescription}
]
export const ELEMENTS={
  fire:{id:'fire',name:skillsText.trailFire,accent:'#ff8d49',damage:1.35,description:skillsText.trailFireDescription},
  ice:{id:'ice',name:skillsText.trailIce,accent:'#69e6ff',damage:0.74,description:skillsText.trailIceDescription},
  earth:{id:'earth',name:skillsText.trailEarth,accent:'#e3c677',damage:0.88,description:skillsText.trailEarthDescription}
}

export const STAGES=[
  {
    id:'graveyard',
    name:worldText.stageGraveyard,
    chapter:'I',rift:['#071239','#2699ba','#ffe2a6'],
    subtitle:worldText.stageGraveyardSubtitle,
    unlocked:true,
    image:'./assets/stills/survival/stage-graveyard.png',
    bossImage:'./assets/stills/survival/boss-count.png',
    bossName:worldText.enemyBossCount,
    wave1Preview:[worldText.enemyBat,worldText.enemyZombie],
    coinBonus:1.0,
    summary:worldText.stageGraveyardSummary
  },
  {
    id:'glacier',
    name:worldText.stageGlacier,
    chapter:'II',rift:['#091c49','#3087eb','#afffff'],
    subtitle:worldText.stageGlacierSubtitle,
    unlocked:false,
    comingSoon:true,
    image:'./assets/stills/survival/stage-glacier.png',
    bossName:worldText.glacierBoss,
    summary:worldText.stageGlacierSummary
  },
  {
    id:'eclipse',
    name:worldText.stageEclipse,
    chapter:'III',rift:['#210b38','#922de8','#ffd5ad'],
    subtitle:worldText.stageEclipseSubtitle,
    unlocked:false,
    comingSoon:true,
    image:'./assets/stills/survival/stage-eclipse.png',
    bossName:worldText.eclipseBoss,
    summary:worldText.stageEclipseSummary
  }
]

export const MAX_WEAPON_SLOTS=6
export const MAX_PASSIVE_SLOTS=6

export const GUARD_MODS={
  repair:{name:skillsText.guardRepair,description:skillsText.guardRepairDescription,amount:.16},
  repulse:{name:skillsText.guardRepulse,description:skillsText.guardRepulseDescription,amount:.47},
  reprisal:{name:skillsText.guardReprisal,description:skillsText.guardReprisalDescription,amount:.26}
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
  angel:{id:'angel',name:skillsText.angel,accent:'#ffdc8c',radius:8.6,charge:1,
    description:skillsText.angelDescription},
  meteors:{id:'meteors',name:skillsText.meteors,accent:'#ff8854',radius:9.6,charge:0.87,
    description:skillsText.meteorsDescription},
  gravity:{id:'gravity',name:skillsText.gravity,accent:'#c19aff',radius:8.95,charge:.91,
    description:skillsText.gravityDescription},
  pillar:{id:'pillar',name:skillsText.pillar,accent:'#8cefff',radius:7.6,charge:1.24,
    description:skillsText.pillarDescription}
}
export const MAX_ULTIMATE_LEVEL=5

export const EVOLUTIONS={
  slash:{name:skillsText.evolvedSlash,partner:'iron_band',level:5,description:skillsText.evolvedSlashDescription},
  shield_parry:{name:skillsText.evolvedShieldParry,partner:'warden_plate',level:3,description:skillsText.evolvedShieldParryDescription},
  orb:{name:skillsText.evolvedOrb,partner:'crimson_candelabra',level:3,description:skillsText.evolvedOrbDescription},
  bolt:{name:skillsText.evolvedBolt,partner:'soul_magnet',level:3,description:skillsText.evolvedBoltDescription},
  needles:{name:skillsText.evolvedNeedles,partner:'scholar_crown',level:3,description:skillsText.evolvedNeedlesDescription},
  orbit:{name:skillsText.evolvedOrbit,partner:'silver_wings',level:3,description:skillsText.evolvedOrbitDescription},
  aura:{name:skillsText.evolvedAura,partner:'vital_heart',level:3,description:skillsText.evolvedAuraDescription},
  lightning:{name:skillsText.evolvedLightning,partner:'quick_tome',level:3,description:skillsText.evolvedLightningDescription},
  beam:{name:skillsText.evolvedBeam,partner:'silver_wings',level:4,description:skillsText.evolvedBeamDescription},
  wave:{name:skillsText.evolvedWave,partner:'iron_band',level:4,description:skillsText.evolvedWaveDescription},
  furrows:{name:skillsText.evolvedFurrows,partner:'silver_wings',level:4,description:skillsText.evolvedFurrowsDescription},
  amber:{name:skillsText.evolvedAmber,partner:'gilded_mask',level:4,description:skillsText.evolvedAmberDescription},
  moon_crown:{name:skillsText.evolvedMoonCrown,partner:'scholar_crown',level:4,description:skillsText.evolvedMoonCrownDescription},
  moonstep:{name:skillsText.evolvedMoonstep,partner:'quick_tome',level:4,description:skillsText.evolvedMoonstepDescription},
  meteor:{name:skillsText.evolvedMeteor,partner:'lucky_clover',level:3,description:skillsText.evolvedMeteorDescription}
}

export const WEAPONS={
  slash:{
    id:'slash',
    name:skillsText.slash,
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
    description:skillsText.slashDescription
  },
  shield_parry:{
    id:'shield_parry',
    name:skillsText.shieldParry,
    icon:'🛡',
    accent:'#5ce4ff',
    slotType:'weapon',
    maxLevel:SHIELD_LEVELS.length,
    baseDamage:4,
    description:skillsText.shieldParryDescription
  },
  orb:{
    id:'orb', name:skillsText.orb, accent:'#ff893a', slotType:'weapon',
    maxLevel:8, baseDamage:5, baseCooldown:2.15, baseRange:13,
    description:skillsText.orbDescription
  },
  needles:{
    id:'needles',name:skillsText.needles,accent:'#7ee6ff',slotType:'weapon',
    maxLevel:6,baseDamage:2.5,baseCooldown:2.08,baseRange:12,
    description:skillsText.needlesDescription
  },
  orbit:{
    id:'orbit',
    name:skillsText.orbit,
    icon:'✦',
    accent:'#6ee7ff',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:2,
    baseCooldown:0.15,
    baseRange:2.75,
    description:skillsText.orbitDescription
  },
  aura:{
    id:'aura',
    name:skillsText.aura,
    icon:'aura',
    accent:'#d398ff',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:2.24,
    baseCooldown:1.57,
    baseRange:3.26,
    description:skillsText.auraDescription
  },
  bolt:{
    id:'bolt',
    name:skillsText.bolt,
    icon:'bolt',
    accent:'#5ce4ff',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:1.5,
    baseCooldown:1.45,
    baseRange:17.0,
    description:skillsText.boltDescription
  },
  lightning:{
    id:'lightning',
    name:skillsText.lightning,
    icon:'⚡',
    accent:'#9be8ff',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:7,
    baseCooldown:3.4,
    baseRange:13.0,
    description:skillsText.lightningDescription
  },
  beam:{
    id:'beam',name:skillsText.beam,accent:'#75efda',slotType:'weapon',
    maxLevel:6,baseDamage:2,baseCooldown:3.18,baseRange:11,
    description:skillsText.beamDescription
  },
  wave:{
    id:'wave',name:skillsText.wave,accent:'#e598ff',slotType:'weapon',
    maxLevel:6,baseDamage:4,baseCooldown:2.6,baseRange:10.4,
    description:skillsText.waveDescription
  },
  furrows:{
    id:'furrows',name:skillsText.furrows,accent:'#55e8ff',slotType:'weapon',
    maxLevel:6,baseDamage:4.7,baseCooldown:2.86,baseRange:10.4,
    description:skillsText.furrowsDescription
  },
  amber:{
    id:'amber',name:skillsText.amber,accent:'#ffbd4e',slotType:'weapon',
    maxLevel:6,baseDamage:2.45,baseCooldown:3.85,baseRange:11.5,
    description:skillsText.amberDescription
  },
  moon_crown:{
    id:'moon_crown',name:skillsText.moonCrown,accent:'#cb83ff',slotType:'weapon',
    maxLevel:6,baseDamage:1.65,baseCooldown:3.08,baseRange:12.5,
    description:skillsText.moonCrownDescription
  },
  moonstep:{
    id:'moonstep',name:skillsText.moonstep,accent:'#80beff',slotType:'weapon',
    maxLevel:6,baseDamage:2.78,baseCooldown:2.88,baseRange:12,
    description:skillsText.moonstepDescription
  },
  meteor:{
    id:'meteor',
    name:skillsText.meteor,
    icon:'☄',
    accent:'#ff8c3a',
    slotType:'weapon',
    maxLevel:8,
    baseDamage:12,
    baseCooldown:5.0,
    baseRange:14.0,
    description:skillsText.meteorDescription
  }
}

export const UPGRADE_TIERS={
  common:{id:'common',rank:0,label:itemsText.rarityCommonLabel,mult:1.0,color:'#9db2c8',glow:'rgba(157,178,200,0.22)'},
  uncommon:{id:'uncommon',rank:1,label:itemsText.rarityUncommonLabel,mult:1.35,color:'#52e69c',glow:'rgba(82,230,156,0.25)'},
  rare:{id:'rare',rank:2,label:itemsText.rarityRareLabel,mult:1.75,color:'#52c8ff',glow:'rgba(82,200,255,0.28)'},
  epic:{id:'epic',rank:3,label:itemsText.rarityEpicLabel,mult:2.25,color:'#c87eff',glow:'rgba(200,126,255,0.32)'},
  legendary:{id:'legendary',rank:4,label:itemsText.rarityLegendaryLabel,mult:3.0,color:'#ffd452',glow:'rgba(255,212,82,0.38)'}
}

export const SLASH_UPGRADES={
  slash_angle:{
    id:'slash_angle',
    category:'param',
    name:skillsText.slash+' · '+itemsText.modifierSlashAngle,
    icon:'🌙',
    accent:'#ff9852',
    baseVal:24,
    unit:'°',
    statKey:'angleDeg',
    maxCap:300,
    weight:28,
    summary:itemsText.modifierSlashAngleSummary
  },
  slash_range:{
    id:'slash_range',
    category:'param',
    name:skillsText.slash+' · '+itemsText.modifierSlashRange,
    icon:'➶',
    accent:'#ff7552',
    baseVal:0.80,
    unit:'m',
    statKey:'rangeBonus',
    maxCap:5.4,
    weight:28,
    summary:itemsText.modifierSlashRangeSummary
  },
  slash_size:{
    id:'slash_size',
    category:'param',
    name:skillsText.slash+' · '+itemsText.modifierSlashSize,
    icon:'⚔',
    accent:'#ff5c52',
    baseVal:0.16,
    dmgVal:0.18,
    statKey:'sizeMult',
    weight:26,
    summary:itemsText.modifierSlashSizeSummary
  },
  slash_speed:{
    id:'slash_speed',
    category:'param',
    name:skillsText.slash+' · '+itemsText.modifierSlashSpeed,
    icon:'⚡',
    accent:'#6ee7ff',
    baseVal:0.14,
    statKey:'speedMult',
    weight:26,
    summary:itemsText.modifierSlashSpeedSummary
  },
  slash_count:{
    id:'slash_count',
    category:'param',
    name:skillsText.slash+' · '+itemsText.modifierSlashCount,
    icon:'✦',
    accent:'#ffe06b',
    baseVal:1,
    statKey:'extraStrikes',
    maxCap:5,
    weight:20,
    summary:itemsText.modifierSlashCountSummary
  },
  aether_wave:{
    id:'aether_wave',
    category:'trait',
    name:'Property · '+itemsText.modifierAetherWave,
    icon:'🌊',
    accent:'#62e4ff',
    maxRank:3,
    basePower:0.65,
    weight:18,
    summary:itemsText.modifierAetherWaveSummary
  },
  cinder_burn:{
    id:'cinder_burn',
    category:'trait',
    name:'Property · '+itemsText.modifierCinderBurn,
    icon:'🔥',
    accent:'#ff7b3a',
    maxRank:3,
    basePower:1.0,
    weight:18,
    summary:itemsText.modifierCinderBurnSummary
  },
  frost_edge:{
    id:'frost_edge',
    category:'trait',
    name:'Property · '+itemsText.modifierFrostEdge,
    icon:'❄',
    accent:'#7ce8ff',
    maxRank:3,
    basePower:0.35,
    weight:18,
    summary:itemsText.modifierFrostEdgeSummary
  },
  storm_arc:{
    id:'storm_arc',
    category:'trait',
    name:'Property · '+itemsText.modifierStormArc,
    icon:'⚡',
    accent:'#b4c8ff',
    maxRank:3,
    basePower:1.0,
    weight:16,
    summary:itemsText.modifierStormArcSummary
  },
  vortex_draw:{
    id:'vortex_draw',
    category:'trait',
    name:'Property · '+itemsText.modifierVortexDraw,
    icon:'🌀',
    accent:'#c888ff',
    maxRank:3,
    basePower:1.0,
    weight:16,
    summary:itemsText.modifierVortexDrawSummary
  },
  soul_siphon:{
    id:'soul_siphon',
    category:'trait',
    name:'Property · '+itemsText.modifierSoulSiphon,
    icon:'🩸',
    accent:'#ff5878',
    maxRank:3,
    basePower:0.08,
    weight:15,
    summary:itemsText.modifierSoulSiphonSummary
  }
}

export const PASSIVES={
  iron_band:{
    id:'iron_band',
    name:itemsText.ironBand,
    icon:'💪',
    accent:'#ff7562',
    maxLevel:5,
    rarity:'common',
    summary:itemsText.ironBandSummary,
    perLevel:{might:0.15}
  },
  quick_tome:{
    id:'quick_tome',
    name:itemsText.quickTome,
    icon:'⏱',
    accent:'#6ee7ff',
    maxLevel:5,
    rarity:'common',
    summary:itemsText.quickTomeSummary,
    perLevel:{attackSpeed:0.14}
  },
  silver_wings:{
    id:'silver_wings',
    name:itemsText.silverWings,
    icon:'🪽',
    accent:'#8df5c3',
    maxLevel:5,
    rarity:'common',
    summary:itemsText.silverWingsSummary,
    perLevel:{moveSpeedPct:0.12,dashCooldown:-0.22},
    milestones:{2:{dashCharges:1},4:{dashCharges:1}}
  },
  lucky_clover:{
    id:'lucky_clover',
    name:itemsText.luckyClover,
    icon:'🍀',
    accent:'#92f78b',
    maxLevel:5,
    rarity:'uncommon',
    summary:itemsText.luckyCloverSummary,
    perLevel:{luck:0.15,critChance:0.025}
  },
  vital_heart:{
    id:'vital_heart',
    name:itemsText.vitalHeart,
    icon:'❤',
    accent:'#ff5c7c',
    maxLevel:5,
    rarity:'common',
    summary:itemsText.vitalHeartSummary,
    perLevel:{maxHp:2,hpRegen:0.08}
  },
  warden_plate:{
    id:'warden_plate',
    name:itemsText.wardenPlate,
    icon:'⛨',
    accent:'#b7c4dc',
    maxLevel:5,
    rarity:'common',
    summary:itemsText.wardenPlateSummary,
    perLevel:{armor:1,knockback:0.15}
  },
  soul_magnet:{
    id:'soul_magnet',
    name:itemsText.soulMagnet,
    icon:'🧲',
    accent:'#79b9ff',
    maxLevel:5,
    rarity:'common',
    summary:itemsText.soulMagnetSummary,
    perLevel:{magnet:1.6}
  },
  scholar_crown:{
    id:'scholar_crown',
    name:itemsText.scholarCrown,
    icon:'✧',
    accent:'#b89bff',
    maxLevel:5,
    rarity:'uncommon',
    summary:itemsText.scholarCrownSummary,
    perLevel:{growth:0.15}
  },
  gilded_mask:{
    id:'gilded_mask',
    name:itemsText.gildedMask,
    icon:'🪙',
    accent:'#ffd15c',
    maxLevel:5,
    rarity:'uncommon',
    summary:itemsText.gildedMaskSummary,
    perLevel:{greed:0.25}
  },
  crimson_candelabra:{
    id:'crimson_candelabra',
    name:itemsText.crimsonCandelabra,
    icon:'◉',
    accent:'#ff9b66',
    maxLevel:5,
    rarity:'uncommon',
    summary:itemsText.crimsonCandelabraSummary,
    perLevel:{area:0.12,critChance:0.06,critMult:0.20}
  },
  echo_duplicator:{
    scope:'global',
    id:'echo_duplicator',
    name:itemsText.echoDuplicator,
    icon:'♊',
    accent:'#ffe885',
    maxLevel:2,
    rarity:'legendary',
    summary:itemsText.echoDuplicatorSummary,
    perLevel:{amount:1,pierce:1}
  }
}

export const CHEST_TYPES={
  barrier:{
    id:'barrier',
    name:itemsText.chestBarrier,
    accent:'#52dcff',
    barrierHpBase:9,
    description:itemsText.chestBarrierDescription
  },
  gold:{
    id:'gold',
    name:itemsText.chestGold,
    accent:'#f4c44e',
    costs:[15,25,40,60],
    description:itemsText.chestGoldDescription
  },
  elite:{
    id:'elite',
    name:itemsText.chestElite,
    accent:'#ff6b57',
    description:itemsText.chestEliteDescription
  }
}

export const PICKUP_CATEGORIES={
  coin:{
    id:'coin',
    label:itemsText.dropCoinLabel,
    items:{
      coin_bronze:{id:'coin_bronze',category:'coin',value:1,color:'#f2bc49',radius:0.24},
      coin_silver:{id:'coin_silver',category:'coin',value:2,color:'#d8e4ff',radius:0.29},
      coin_gold:{id:'coin_gold',category:'coin',value:10,color:'#ffe878',radius:0.35}
    }
  },
  run:{
    id:'run',
    label:itemsText.dropRunLabel,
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
    name:worldText.enemyBat,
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
    name:worldText.enemyZombie,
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
    name:worldText.enemySlime,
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
    name:worldText.enemyMiniSlime,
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
    name:worldText.enemySkeleton,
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
    name:worldText.enemyCultist,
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
    name:worldText.enemyEliteSkeleton,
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
    name:worldText.enemyEliteGargoyle,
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
    archetype:'elite_oracle',name:worldText.enemyEliteOracle,tier:4,bodyType:'pawn',hp:95,speed:1.55,
    damage:3,radius:0.86,scale:1.5,isElite:true,dropsChest:'elite',xp:'xp_large',
    coinChance:1,coinValue:'coin_gold',bodyColor:'#49327a',eyeColor:'#f592ff'
  },
  boss_count:{
    archetype:'boss_count',
    name:worldText.enemyBossCount,
    tier:5,
    bodyType:'boss',
    hp:10000,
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
  {index:1,start:0,end:38,label:worldText.wave1Label,spawnInterval:2.55,minAlive:2,maxAlive:7,batch:1,
    pool:['bat','zombie']},
  {index:2,start:38,end:88,label:worldText.wave2Label,spawnInterval:1.92,minAlive:3,maxAlive:13,batch:2,
    pool:['bat','zombie','slime'],eliteAt:62,eliteType:'elite_skeleton'},
  {index:3,start:88,end:143,label:worldText.wave3Label,spawnInterval:1.46,minAlive:6,maxAlive:20,batch:2,
    pool:['zombie','bat','skeleton','cultist','slime'],eliteAt:118,eliteType:'elite_gargoyle'},
  {index:4,start:143,end:200,label:worldText.wave4Label,spawnInterval:1.09,minAlive:9,maxAlive:30,batch:3,
    pool:['bat','cultist','slime','skeleton','zombie'],eliteAt:172,eliteType:'elite_oracle'},
  {index:5,start:200,end:260,label:worldText.wave5Label,spawnInterval:0.92,minAlive:14,maxAlive:41,batch:3,
    pool:['skeleton','cultist','bat','slime','zombie'],eliteAt:232,eliteType:'elite_skeleton'},
  {index:6,start:260,end:315,label:worldText.wave6Label,spawnInterval:0.84,minAlive:17,maxAlive:52,batch:4,
    pool:['skeleton','slime','cultist','bat'],eliteAt:288,eliteType:'elite_gargoyle'},
  {index:7,start:315,end:Infinity,label:worldText.enemyBossCount,spawnInterval:1.65,minAlive:6,maxAlive:18,batch:2,
    pool:['bat','zombie','skeleton'],bossAt:315,bossType:'boss_count'}
]

export const BARRIER_BOOST_POOL=[
  {id:'might_up',label:itemsText.boostMightUpLabel,icon:'💪',accent:'#ff7562',bonus:{might:0.18}},
  {id:'haste_up',label:itemsText.boostHasteUpLabel,icon:'⏱',accent:'#6ee7ff',bonus:{attackSpeed:0.16}},
  {id:'speed_up',label:itemsText.boostSpeedUpLabel,icon:'🪽',accent:'#8df5c3',bonus:{moveSpeedPct:0.14}},
  {id:'luck_up',label:itemsText.boostLuckUpLabel,icon:'🍀',accent:'#92f78b',bonus:{luck:0.20}},
  {id:'crit_up',label:itemsText.boostCritUpLabel,icon:'◉',accent:'#ff9b66',bonus:{critChance:0.10}},
  {id:'dash_dot',label:itemsText.boostDashDotLabel,icon:'●',accent:'#8be8ff',bonus:{dashCharges:1}},
  {id:'magnet_up',label:itemsText.boostMagnetUpLabel,icon:'🧲',accent:'#ffd15c',bonus:{magnet:2.0,greed:0.15}},
  {id:'heal_max',label:itemsText.boostHealMaxLabel,icon:'❤',accent:'#52f09c',bonus:{maxHp:3},fullHeal:true},
  {id:'unlock_shield',label:itemsText.boostUnlockShieldLabel,icon:'🛡',accent:'#f3c65d',grantWeapon:'shield_parry'}
]

export function getHero(id){
  return HEROES.find(h=>h.id===id)||HEROES[0]
}

export function getStage(id?){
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
