import worldText from '../i18n/en/survivalWorld.js'
// The bestiary, combat and HUD use the same phase order and cast timings.
export const phases=[
  {name:worldText.phaseHunt,threshold:1,ward:108,interval:2.86,pace:1,patterns:['hunt','shears','charge','rain','fan','dive']},
  {name:worldText.phaseRedMoon,threshold:.68,ward:132,interval:2.29,pace:1.13,patterns:['tide','dive','lattice','hunt','cage','shears','fan','rain']},
  {name:worldText.phaseBloodlust,threshold:.33,ward:164,interval:1.89,pace:1.28,patterns:['tide','hunt','eclipse','dive','shears','fan','tide','rain','lattice','cage']}
]
export const elitePatterns={
  elite_skeleton:['charge','fault','sweep'],
  elite_gargoyle:['dive','fan','dive','fault'],
  elite_oracle:['hunt','cage','fan']
}
export const moves={
  chase:worldText.attackChase,split:worldText.attackSplit,orb:worldText.attackOrb,lunge:worldText.attackLunge,charge:worldText.attackCharge,fault:worldText.attackFault,sweep:worldText.attackSweep,
  dive:worldText.attackDive,fan:worldText.attackFan,hunt:worldText.attackHunt,cage:worldText.attackCage,
  rain:worldText.attackRain,tide:worldText.attackTide,
  shears:worldText.attackShears,lattice:worldText.attackLattice,eclipse:worldText.attackEclipse
}
export function castTime(action,elite,stage=0){
  if(action==='tide')return stage===2?.97:1.17
  if(action==='shears')return stage===2?1.12:1.26
  if(action==='lattice')return stage===2?1.19:1.34
  if(action==='eclipse')return 1.4
  if(action==='dive')return 1.28
  if(action==='orb'||action==='chase'||action==='split')return 0
  return elite?.87:.55
}
export const TIDE_WIDTH=.32
export const TIDE_RADIUS=15.4
