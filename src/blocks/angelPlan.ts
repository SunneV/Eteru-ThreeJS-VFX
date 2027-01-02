// Shared by the converter and the block. The plan has no Three.js dependency.
import {combatConfig,planCombat} from '../combat/plan.js'
import {mistSettings} from '../combat/mistSettings.js'

export function angelRecipe(input:{wingPitch?:number,power?:string,seed?:number,colors?:string[],lod?:number,wingMotion?:string}={}){
  const {power,seed,colors,lod,wingMotion}=input
  return combatConfig({type:'special',variant:'angelic',power,seed,lod,wingMotion,
    wingPitch:input.wingPitch,
    ...mistSettings(input),
    skin:'light',camera:'cinema',defenses:['hit'],enemies:1,impact:'launch',force:154,
    colors:[colors?.[0],colors?.[1],colors?.[2],'#fffce9',colors?.[4]]})
}

export function angelTimeline(config){
  const plan=planCombat(config)
  const {angel}=plan.beats[0]
  const point=(id,label,time,color)=>({id,label,at:time/plan.duration,color})
  return {duration:+plan.duration.toFixed(5),beats:[
    point('lift','Takeoff',angel.lift,'#38d9ff'),
    point('hover','Hover',angel.hover,'#ffe59a'),
    point('release','Dive',angel.launch,'#ffb543'),
    point('impact','Impact',angel.contact,'#fffce9'),
    point('recover','Recovery',angel.recover,'#a8c8ff')
  ]}
}
