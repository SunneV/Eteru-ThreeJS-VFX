import * as T from 'three'
import {disposeTree} from '../../core/dispose.js'
import {sat} from '../../combat/math.js'
import {sparks} from '../../combat/surfaces.js'
import {angelStrike} from './angel.js'
import {dawnPillar} from './pillar.js'
import {impactField} from './impact.js'
import {ultimateWave} from './timing.js'

// All elements, including the contact crest, are authored in the same 8 m
// space. A larger cast moves the actual geometry and the particles together.
const extent=8
const principal={angel:angelStrike,pillar:dawnPillar}

export function createUltimateStage(parent,spells,particleDensity=1){
  const root=new T.Group()
  root.name='Ultimate'
  root.visible=false
  root.rotation.y=Math.PI/4
  parent.add(root)

  // The editor can double the particle budget. Keep the game pool fixed
  // and guarantee space for the impact burst even at minimum density.
  const density=Number.isFinite(particleDensity)?Math.min(2,Math.max(.06,particleDensity)):1
  const particles=sparks(root,Math.ceil(640*Math.max(1,density)))
  const field=impactField(root,particles.emit,extent,density)
  const entries=new Map()
  for(const {key:id,tones,build=principal[id]} of spells){
    const colors=tones.map(hex=>new T.Color(hex))
    const stage=new T.Group()
    stage.name=id
    stage.visible=false
    root.add(stage)
    entries.set(id,{stage,colors,sample:build(stage,colors,particles.emit,extent)})
  }
  let active=null,disposed=false
  function sync(cast,lod=2){
    if(disposed)return
    const next=cast&&cast.age>=0&&cast.age<cast.duration&&cast.radius>0?entries.get(cast.id):null
    if(active!==next&&active)active.stage.visible=false
    active=next
    root.visible=!!active
    if(!active)return
    root.position.set(cast.x,0,cast.z)
    root.scale.setScalar(cast.radius/extent)
    active.stage.visible=true
    const power=sat((cast.level-1)*.25)
    particles.clear()
    field(cast,lod,power,active.colors,ultimateWave(cast)/cast.radius)
    active.sample(cast,lod,power,density)
    particles.flush()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    entries.clear()
    disposeTree(root)
  }
  return {sync,reset:()=>sync(null),dispose}
}
