import * as T from 'three'
import {classicHash} from '../classic/period.js'
import {shot} from './projectile.js'
import {streams} from './streams.js'
import {struck} from '../../core/wardModes.js'
import {wardTraits} from './catalog.js'

const {smoothstep}=T.MathUtils
const cell=value=>({value})
export function motion(group,r,site,options:{cyclone?:boolean,ambient?:boolean}={}){
  const mode=r.shieldMode,hit=struck(mode)
  const traits=wardTraits(r)
  const dissipate=mode==='raise'
  const echo=mode==='impact'&&traits.mirror
  const [ink,tint,flare]=r.colors.map(c=>cell(new T.Color(c)))
  const uniforms:Record<string,import('three').IUniform>={ink,tint,flare,site:cell(site),turn:cell(0),age:cell(-1),charge:cell(1),
    blast:cell(hit?(r.force??1)*(traits.damp??1):0),shift:cell(classicHash(r.seed??r.id,191)*6.2831853),
    drain:cell(+(mode==='absorb')),shatter:cell(+(mode==='break')),bounce:cell(Number(!!echo)),
    cyclone:cell(options.cyclone?1:0),rupture:cell(mode==='break'?(r.wardBreak==='implode'?1:r.wardBreak==='cleave'?2:0):0),
    shot:cell(shot[traits.cast]??shot.ray),overload:cell(Number(!!traits.overload)),
    dismiss:cell(+(dissipate&&!!r.dismissShield)),rain:cell(Number(!!traits.rain)),fade:cell(+dissipate)}
  streams(group,r,uniforms,options)
  function update(phase){
    uniforms.turn.value=phase*2*Math.PI
    uniforms.age.value=hit?phase-.36:-1
    const start=r.wardRestore?.43:.24
    uniforms.charge.value=dissipate?smoothstep(phase,0,start)*(1-smoothstep(phase,.64,1)):1
  }
  return {uniforms,update}
}
