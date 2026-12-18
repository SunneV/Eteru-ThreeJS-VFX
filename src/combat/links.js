import {combatConfig} from './plan.js'

export function combatLink(input){
  const {type,colors,defenses,...rest}=combatConfig(input)
  return '?'+new URLSearchParams({combat:type,...rest,defenses:defenses.join(','),colors:colors.map(x=>x.slice(1)).join(',')})
}

export function readCombat(params){
  return combatConfig({...Object.fromEntries(params),type:params.get('combat'),
    defenses:params.get('defenses')?.split(','),
    colors:params.get('colors')?.split(',').map(x=>'#'+x)})
}
