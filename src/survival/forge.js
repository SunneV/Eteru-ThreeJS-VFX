// A purchase always changes one stat. Prices, the effect preview and the
// permanent run bonus all read the same definition.
export const departments={
  heroes:{label:'Heroes',note:'Recruit once. Try any locked hero for 60 seconds.'},
  spells:{label:'Spells',note:'All heroes share unlocks. A locked skill can drop for one run.'},
  offense:{label:'Training',note:'Permanent attack training for every hero.'},
  defense:{label:'Guard',note:'Survive longer and recover between waves.'},
  utility:{label:'Fortune',note:'Improve your rewards and control the next draft.'},
  relics:{label:'Relics',note:'Equip one starting gift. Switch freely between runs.'},
  oaths:{label:'Oaths',note:'Finish a run to earn each bounty once. Practice and retreats do not count.'}
}

function rank(section,name,icon,stat,amount,prices,unit='%'){
  return {section,name,icon,stat,amount,prices,unit}
}
export const FORGE={
  temper:rank('offense','Tempered edge','slash','might',.05,[120,240,480,750]),
  tempo:rank('offense','Quick draw','quick_tome','attackSpeed',.035,[155,330,610]),
  lens:rank('offense','Faultless eye','aim','critChance',.018,[135,285,510,840]),
  reach:rank('offense','Wide horizon','wave','area',.045,[190,395,690]),
  fletching:rank('offense','Tailwind','bolt','projSpeed',.065,[95,210,375]),
  vitality:rank('defense','Vitality','vital_heart','maxHp',1,[80,160,320,640],''),
  stride:rank('defense','Light step','silver_wings','moveSpeedPct',.04,[100,200,400]),
  armor:rank('defense','Fitted plate','warden_plate','armor',1,[360,890],''),
  renewal:rank('defense','Second wind','heal','hpRegen',.015,[170,370,740],' HP/s'),
  reflex:rank('defense','Fleet recovery','dash','dashCooldown',-.16,[140,295,560],' s'),
  purse:rank('utility','Bounty','coins','greed',.10,[125,250,500]),
  fortune:rank('utility','Fortune','lucky_clover','luck',.08,[150,300,600]),
  draw:rank('utility','Second chance','refresh','rerolls',1,[200,500],''),
  lodestone:rank('utility','Lodestone','soul_magnet','magnet',.55,[90,205,435],' m'),
  study:rank('utility','Field notes','scholar_crown','growth',.045,[145,340,665])
}
const labels={
  might:'Damage',attackSpeed:'Attack speed',critChance:'Critical chance',area:'Attack size',
  projSpeed:'Projectile speed',maxHp:'Maximum health',moveSpeedPct:'Movement speed',armor:'Armor',
  hpRegen:'Regeneration',dashCooldown:'Dash cooldown',greed:'Coin value',luck:'Luck',
  rerolls:'Rerolls',magnet:'Pickup range',growth:'Experience gained'
}
export function rankEffect(def,rank){
  const n=def.amount*rank
  const value=Number((n*(def.unit==='%'?100:1)).toFixed(3))
  return {label:labels[def.stat],value:(value>0?'+':'')+value+def.unit}
}
export function forgeBonus(forge={}){
  const bonus={rerolls:0}
  for(const [id,def] of Object.entries(FORGE)){
    const count=Math.max(0,Math.min(def.prices.length,Math.floor(forge[id]||0)))
    if(count)bonus[def.stat]=count*def.amount
  }
  return bonus
}

export const RELICS={
  ward:{name:'First light',icon:'shield_parry',price:630,accent:'#69daff',
    description:'Start with level 1 Aegis. It occupies one skill slot.'},
  ember:{name:'Cinder boots',icon:'fire',price:520,accent:'#ff8d49',
    description:'Every dodge leaves a damaging trail of fire from level 1.',element:'fire'},
  frost:{name:'Winter tracks',icon:'ice',price:570,accent:'#69e6ff',
    description:'Dodge to chill enemies. Repeated frost hits freeze ordinary foes.',element:'ice'},
  stone:{name:'Fault line',icon:'earth',price:590,accent:'#e3c677',
    description:'Every dodge raises a ridge of stones that staggers enemies.',element:'earth'},
  spring:{name:'Storm step',icon:'dash',price:720,accent:'#65f1d2',
    description:'Start with Blink. Rift Gate is your next movement upgrade.'},
  crown:{name:'Dawn seal',icon:'angel',price:840,accent:'#ffe08c',
    description:'Your first Rare ultimate arrives fully charged at level 2.'}
}
export function equipStart(run,id){
  const relic=RELICS[id]
  if(!relic)return
  run.relic=id
  if(relic.element)run.element=relic.element
  if(id==='ward')run.weapons.shield_parry=(run.weapons.shield_parry||0)+1
  if(id==='spring')run.dashLevel=2
}

export const OATHS=[
  {id:'dawn',name:'First watch',goal:'Secure the first wave',icon:'vital_heart',value:1,key:'waves',coins:50},
  {id:'champion',name:'Giant slayer',goal:'Defeat an elite',icon:'elite',value:1,key:'elites',coins:65},
  {id:'hundred',name:'Grave keeper',goal:'Defeat 100 foes in a run',icon:'kills',value:100,key:'kills',coins:80},
  {id:'streak',name:'Unbroken',goal:'Chain 25 defeats',icon:'lightning',value:25,key:'streak',coins:90},
  {id:'aegis',name:'Hold the line',goal:'Block 40 hits in a run',icon:'shield_parry',value:40,key:'blocks',coins:100},
  {id:'evolution',name:'Awakened',goal:'Evolve two skills in a run',icon:'evolution',value:2,key:'evolutions',coins:125},
  {id:'count',name:'Crimson dawn',goal:'Defeat the Crimson Wing Count',icon:'ultima',value:1,key:'victories',coins:180}
]
export function achievements(run){
  return {
    waves:run.wavesCleared,elites:run.elites,kills:run.kills,streak:run.bestCombo,
    blocks:run.blocks,evolutions:Object.keys(run.evolved).length,victories:Number(run.bossDefeated)
  }
}
