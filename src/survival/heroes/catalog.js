const baseStats={
  maxHp:10,hpRegen:0.04,armor:0,moveSpeed:4.65,might:1,attackSpeed:1,
  area:1,projSpeed:1,amount:0,critChance:0.08,critMult:1.75,knockback:1,
  pierce:0,magnet:3.8,growth:1,greed:1,luck:0.10,dashCharges:1,dashCooldown:3.2
}

function hero(id,name,title,startWeapon,accent,price,summary,stats,{shots=1,tempo=1,facing=-.34}={}){
  return {id,name,title,startWeapon,accent,price,summary,primaryShots:shots,tempo,facing,unlocked:price===0,
    portrait:'./assets/stills/survival/hero-'+id+'.png',baseStats:{...baseStats,...stats}}
}

export const HEROES=[
  hero('knight','Knight','Crimson Knight','slash','#ff6854',0,
    'Cut sweeping arcs. Every fifth swing crosses both edges.',{}),
  hero('mage','Aether Mage','Ember Arcanist','orb','#66dfff',1000,
    'Cast explosive fireballs. Larger blasts and faster cooldowns.',
    {maxHp:8,area:1.20,attackSpeed:1.24,projSpeed:1.15},{facing:.32}),
  hero('ranger','Wind Ranger','Gale Archer','bolt','#6be9ae',2000,
    'Fire twin piercing arrows. Sprint between targets and land critical hits.',
    {maxHp:8,moveSpeed:5.25,pierce:1,critChance:0.20,projSpeed:1.32},{facing:.27,shots:2}),
  hero('weaver','Star Weaver','Shard Seer','needles','#8fe8ff',4100,
    'Weave a halo of needles. Start with one target lock and draw gems from farther away.',
    {maxHp:8,magnet:4.7,projSpeed:1.16,growth:1.09},{facing:-.26,tempo:1.17}),
  hero('shinobi','Mist Shinobi','Whirling Shadow','orbit','#52f1ed',4750,
    'Steer a ring of shuriken. Pull it close, then fling it out. Start with two dashes.',
    {maxHp:8,moveSpeed:5.25,critChance:.16,dashCharges:2,projSpeed:1.19},{facing:.32}),
  hero('caller','Storm Caller','Thunder Lancer','lightning','#9dc6ff',5400,
    'Strike one foe. Your lightning jumps to three more foes.',
    {maxHp:8,projSpeed:1.24,critMult:2.06,critChance:.15},{facing:.42,tempo:1.49}),
  hero('binder','Tide Binder','Keeper of Currents','beam','#5ce8cf',6100,
    'Steer a ray that draws enemies into the current and pierces the entire line.',
    {maxHp:9,area:1.14,moveSpeed:4.87},{facing:.24,tempo:1.34}),
  hero('duelist','Moon Duelist','Silver Edge','wave','#f5a2ff',6800,
    'Split a crescent into twin blades. Move to steer both returning arcs through the horde.',
    {maxHp:9,moveSpeed:5.05,attackSpeed:1.15,critChance:.17},{facing:.21,tempo:1.36}),
  hero('titan','Ash Titan','Cinder Smith','meteor','#ff8550',7500,
    'Call a meteor with your hammer. The first blast leaves surviving foes burning.',
    {maxHp:13,moveSpeed:4.1,knockback:1.22,projSpeed:1.22},{facing:.35,tempo:1.64}),
  hero('warden','Sun Warden','Dawn Sentinel','shield_parry','#ffd464',8200,
    'Aim a golden shockwave with your shield. It regenerates between blocks.',
    {maxHp:11,moveSpeed:4.38,knockback:1.21},{facing:-.32}),
  hero('breaker','Rime Breaker','Glacier Blade','furrows','#7ae7ff',8950,
    'Strike the earth to split a blade in two. The forks chill their victims.',
    {maxHp:11,moveSpeed:4.48,projSpeed:1.14},{facing:.16,tempo:1.43}),
  hero('beekeeper','Amber Keeper','Keeper of the Hive','amber','#ffc35b',9650,
    'Trap foes in amber. Every fourth enemy defeated by the rain drops a silver coin.',
    {maxHp:9,greed:1.15,area:1.09,magnet:4.26},{facing:.34,tempo:1.33}),
  hero('regent','Night Regent','Queen of Glass','moon_crown','#dd9fff',10400,
    'Command enemies to charge their own ranks. Pass the crown on or steal blades from wards.',
    {maxHp:8,luck:.27,attackSpeed:1.12},{facing:-.13,tempo:1.27}),
  hero('witch','Dusk Witch','Soul Reaper','aura','#d698ff',10800,
    'Sweep a scythe through the horde. Hit two foes to steal life.',
    {maxHp:9,area:1.12,luck:0.28,attackSpeed:1.07,might:1.08},{facing:-.48}),
  hero('phantom','Phantom','Phantom Archer','moonstep','#a9ceff',11200,
    'Leave explosive shades. Dash inside the blue ring for a bonus arrow. Echoes recharge your dash.',
    {maxHp:8,moveSpeed:5.07,dashCooldown:2.48,dashCharges:2},{facing:.31,tempo:1.35})
]
