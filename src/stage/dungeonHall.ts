// Gothic dungeon nave & Moonlit Gothic Cathedral stage with ribbed columns,
// pointed vault arches, reflective blue-slate floor, volumetric moonlight shaft,
// wrought-iron chandelier on 4 chains, and deterministic multi-stage destruction
// (pillar graze, pillar break, chandelier drop, ceiling shatter + 40 boulders,
// gravity levitation pull & outward blast). Pure f(tSim, outcome, events).
import * as T from 'three'
import {lcg} from '../core/rng.js'
import {disposeTree} from '../core/dispose.js'
import {dungeonMaterials,addVault,bakeCathedral} from './dungeonMasonry.js'
import {createPillars} from './dungeonPillars.js'
import {createBoulders} from './dungeonBoulders.js'
import {smooth} from './stageProgress.js'
import {createNaveFloor} from './dungeonFloor.js'
import {createChandelier} from './dungeonChandelier.js'

const noEvents=[]

export function createDungeonHall(params:{seed?:number,mood?:string,hallScale?:number,braziers?:boolean,brazierIntensity?:number,breakAt?:number,gravityField?:boolean,destructiblePillars?:number[],chandelierDropAt?:number,pillarGrazeAt?:number,ceilingShatterAt?:number}={},opts:{seed?:number}={}){
  const seed=(params.seed??opts.seed??1337)>>>0
  const rng=lcg(seed)
  const isMoonlit=params.mood==='moonlit'
  const S=Math.max(0.5,Number(params.hallScale??1.0))
  const R=1+(S-1)*0.48
  const showBraziers=params.braziers!==undefined?Boolean(params.braziers):!isMoonlit
  const group=new T.Group()
  group.name='stage_dungeon_hall'

  const materials=dungeonMaterials(isMoonlit)
  const {crackMat,archCrackMat}=materials
  const rubble=new T.DodecahedronGeometry(1)
  const settings={S,R,rng,isMoonlit,showBraziers,rubble,materials}

  const updateFloor=createNaveFloor(group,settings)
  const columns=createPillars(group,params,settings)
  const {pillars}=columns
  addVault(group,pillars,settings)

  // Warm amber brazier lights (when braziers enabled)
  const brazierLights=[]
  if(showBraziers){
    for(const bz of [-2.7*S,2.7*S]){
      const pl=new T.PointLight(0xff8c38,params.brazierIntensity??4.5,14*S,1.6)
      pl.position.set(0,3.2*S,bz)
      group.add(pl)
      brazierLights.push({light:pl,base:params.brazierIntensity??4.5,phase:bz})
    }
  }

  const chandelier=createChandelier(group,settings)
  const boulders=createBoulders(group,params,settings)
  bakeCathedral(group,pillars,settings,chandelier,boulders)

  let fractured=false
  let grazedPillar=false
  let droppedChandelier=false
  let ceilingShattered=false

  function update(tSim=0,outcome=null,events=noEvents,gravity=null){
    const t=Math.max(0,tSim)
    const breakAt=params.breakAt??(outcome?.result==='break'?outcome.breakAt:null)??
      (Array.isArray(events)?events.find(e=>e.type==='break')?.t:null)??null
    const dropAt=params.chandelierDropAt??(breakAt!=null?breakAt+0.35:null)
    const grazeAt=params.pillarGrazeAt??null
    const shatterAt=params.ceilingShatterAt??null
    const ageBreak=breakAt!=null?t-breakAt:-1
    fractured=ageBreak>=0
    const fracProg=fractured?smooth(ageBreak/0.65):0

    const ageGraze=grazeAt!=null?t-grazeAt:-1
    grazedPillar=ageGraze>=0

    columns.update(t,ageGraze,ageBreak,fracProg)
    const activeFloorCrack=updateFloor(ageBreak,ageGraze,fracProg)
    droppedChandelier=chandelier.update(t,dropAt)

    // Ceiling shatter cracks + 40 boulders + gravity pull & release blast
    const ageShatter=shatterAt!=null?t-shatterAt:-1
    ceilingShattered=ageShatter>=0
    if(ceilingShattered){
      const glowProg=smooth(ageShatter/0.35)
      archCrackMat.opacity=glowProg*0.95
      archCrackMat.emissiveIntensity=1.6*glowProg*Math.exp(-Math.max(0,ageShatter-0.4)*0.22)
    }else{
      archCrackMat.opacity=0
      archCrackMat.emissiveIntensity=0
    }

    boulders.update(t,shatterAt,ageShatter,gravity)

    crackMat.visible=activeFloorCrack
    archCrackMat.visible=ceilingShattered

    // Brazier flicker
    for(const b of brazierLights){
      b.light.intensity=b.base*(0.92+0.08*Math.sin(t*7.4+b.phase))
    }
  }

  function getAnchor(name){
    if(name==='center')return [0,0,0]
    if(name==='chandelier')return [0,chandelier.height,0]
    if(name==='ceiling')return [0,(isMoonlit?9.2:8.4)*S,0]
    if(typeof name==='string'&&name.startsWith('pillar_')){
      const idx=Number(name.slice(7))
      const p=Number.isInteger(idx)?pillars[idx]:null
      return p?[p.px,0,p.pz]:null
    }
    return null
  }

  update(0,null,[])

  return {
    group,
    preset:'dungeon-hall',
    get fractured(){return fractured},
    get grazedPillar(){return grazedPillar},
    get droppedChandelier(){return droppedChandelier},
    get ceilingShattered(){return ceilingShattered},
    getAnchor,
    update,
    dispose:()=>disposeTree(group)
  }
}
