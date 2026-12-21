import heroesText from '../../i18n/en/survivalHeroes.js'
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
  hero('knight',heroesText.knight,heroesText.knightTitle,'slash','#ff6854',0,
    heroesText.knightSummary,{}),
  hero('mage',heroesText.mage,heroesText.mageTitle,'orb','#66dfff',1000,
    heroesText.mageSummary,
    {maxHp:8,area:1.20,attackSpeed:1.24,projSpeed:1.15},{facing:.32}),
  hero('ranger',heroesText.ranger,heroesText.rangerTitle,'bolt','#6be9ae',2000,
    heroesText.rangerSummary,
    {maxHp:8,moveSpeed:5.25,pierce:1,critChance:0.20,projSpeed:1.32},{facing:.27,shots:2}),
  hero('weaver',heroesText.weaver,heroesText.weaverTitle,'needles','#8fe8ff',4100,
    heroesText.weaverSummary,
    {maxHp:8,magnet:4.7,projSpeed:1.16,growth:1.09},{facing:-.26,tempo:1.17}),
  hero('shinobi',heroesText.shinobi,heroesText.shinobiTitle,'orbit','#52f1ed',4750,
    heroesText.shinobiSummary,
    {maxHp:8,moveSpeed:5.25,critChance:.16,dashCharges:2,projSpeed:1.19},{facing:.32}),
  hero('caller',heroesText.caller,heroesText.callerTitle,'lightning','#9dc6ff',5400,
    heroesText.callerSummary,
    {maxHp:8,projSpeed:1.24,critMult:2.06,critChance:.15},{facing:.42,tempo:1.49}),
  hero('binder',heroesText.binder,heroesText.binderTitle,'beam','#5ce8cf',6100,
    heroesText.binderSummary,
    {maxHp:9,area:1.14,moveSpeed:4.87},{facing:.24,tempo:1.34}),
  hero('duelist',heroesText.duelist,heroesText.duelistTitle,'wave','#f5a2ff',6800,
    heroesText.duelistSummary,
    {maxHp:9,moveSpeed:5.05,attackSpeed:1.15,critChance:.17},{facing:.21,tempo:1.36}),
  hero('titan',heroesText.titan,heroesText.titanTitle,'meteor','#ff8550',7500,
    heroesText.titanSummary,
    {maxHp:13,moveSpeed:4.1,knockback:1.22,projSpeed:1.22},{facing:.35,tempo:1.64}),
  hero('warden',heroesText.warden,heroesText.wardenTitle,'shield_parry','#ffd464',8200,
    heroesText.wardenSummary,
    {maxHp:11,moveSpeed:4.38,knockback:1.21},{facing:-.32}),
  hero('breaker',heroesText.breaker,heroesText.breakerTitle,'furrows','#7ae7ff',8950,
    heroesText.breakerSummary,
    {maxHp:11,moveSpeed:4.48,projSpeed:1.14},{facing:.16,tempo:1.43}),
  hero('beekeeper',heroesText.beekeeper,heroesText.beekeeperTitle,'amber','#ffc35b',9650,
    heroesText.beekeeperSummary,
    {maxHp:9,greed:1.15,area:1.09,magnet:4.26},{facing:.34,tempo:1.33}),
  hero('regent',heroesText.regent,heroesText.regentTitle,'moon_crown','#dd9fff',10400,
    heroesText.regentSummary,
    {maxHp:8,luck:.27,attackSpeed:1.12},{facing:-.13,tempo:1.27}),
  hero('witch',heroesText.witch,heroesText.witchTitle,'aura','#d698ff',10800,
    heroesText.witchSummary,
    {maxHp:9,area:1.12,luck:0.28,attackSpeed:1.07,might:1.08},{facing:-.48}),
  hero('phantom',heroesText.phantom,heroesText.phantomTitle,'moonstep','#a9ceff',11200,
    heroesText.phantomSummary,
    {maxHp:8,moveSpeed:5.07,dashCooldown:2.48,dashCharges:2},{facing:.31,tempo:1.35})
]
