// The bestiary, combat and HUD use the same phase order and cast timings.
export const phases=[
  {name:'I · The Hunt',threshold:1,ward:108,interval:2.86,pace:1,patterns:['hunt','charge','rain','fan','dive']},
  {name:'II · Red Moon',threshold:.68,ward:132,interval:2.29,pace:1.13,patterns:['tide','dive','hunt','cage','fan','rain']},
  {name:'III · Bloodlust',threshold:.33,ward:164,interval:1.89,pace:1.28,patterns:['tide','hunt','dive','fan','tide','rain','cage']}
]
export const elitePatterns={
  elite_skeleton:['charge','fault','sweep'],
  elite_gargoyle:['dive','fan','dive','fault'],
  elite_oracle:['hunt','cage','fan']
}
export const moves={
  chase:'Pursuit',split:'Split',orb:'Arcane bolt',lunge:'Lunge',charge:'Skull rush',fault:'Fault line',sweep:'Grave sweep',
  dive:'Wing dive',fan:'Thorn fan',hunt:'Seeking bolts',cage:'Hex cage',
  rain:'Falling stars',tide:'Crimson tide'
}
export function castTime(action,elite,stage=0){
  if(action==='tide')return stage===2?.97:1.17
  if(action==='dive')return 1.28
  if(action==='orb'||action==='chase'||action==='split')return 0
  return elite?.87:.55
}
export const TIDE_WIDTH=.32
export const TIDE_RADIUS=15.4
