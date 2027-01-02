import * as T from 'three'
import {bladeLevel} from '../swings.js'
import {sat} from '../../combat/math.js'
import {SLASH_UPGRADES,WEAPONS} from '../data.js'

// All active traits tint the metal. Their separate particle paths keep a
// mixed build legible even when several colours blend into the same hue.
const styles={aether_wave:2,cinder_burn:0,frost_edge:3,storm_arc:1,vortex_draw:5,soul_siphon:5}
const traits=Object.entries(styles).map(([id,style])=>{
  const {accent,basePower,maxRank}=SLASH_UPGRADES[id]
  return {id,style,basePower,maxRank,color:new T.Color(accent)}
})
const steel=[0x680c14,0xef331e,0xffac41,0xfff0cf]
const eclipse=[0x37098c,0x9642ff,0xffb05b,0xfffaec]

export function temperBlade(){
  const colors=steel.map(hex=>new T.Color(hex))
  const dye=new T.Color()
  const affixes=traits.map(trait=>({...trait,strength:0}))
  const baseBlade={colors,affixes,style:0,level:0,width:0,energy:0}
  const blade:typeof baseBlade & {set?:(profile:ReturnType<typeof import('../stats.js').computeSlashProfile>)=>void}=baseBlade
  blade.set=profile=>{
    const base=profile.evolved?eclipse:steel
    const level=bladeLevel(profile)
    let max=0,total=0
    dye.setRGB(0,0,0)
    blade.style=0
    for(const trait of affixes){
      const gift=profile.traits[trait.id]
      if(!gift){trait.strength=0;continue}
      const force=gift.power??gift.rank*trait.basePower
      const strength=trait.strength=.6*gift.rank/trait.maxRank+.4*force/(force+trait.basePower)
      dye.r+=trait.color.r*strength
      dye.g+=trait.color.g*strength
      dye.b+=trait.color.b*strength
      total+=strength
      if(strength>max){
        max=strength
        blade.style=trait.style
      }
    }
    for(let i=0;i<colors.length;i++)colors[i].setHex(base[i])
    if(total){
      dye.multiplyScalar(1/total)
      colors[1].lerp(dye,.65+.3*max)
      colors[2].lerp(dye,.84).multiplyScalar(1.16+.48*max)
      colors[0].lerp(dye,.23)
    }
    blade.level=level
    blade.width=Math.min(1,.51+.17*profile.sizeMult+.1*level+(profile.evolved?.1:0))
    blade.energy=.91+.24*level+.21*sat(Math.log2(1+profile.damage/WEAPONS.slash.baseDamage)/4)
    colors[2].multiplyScalar(1+.36*level)
  }
  return blade
}
