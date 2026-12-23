import * as T from 'three'
import {createDungeonHall} from './dungeonHall.js'
import {createCathedral} from './cathedral/index.js'
import {createTrainingArena} from './trainingArena.js'
import {createMeadowAqueduct} from './meadowAqueduct.js'

export const STAGE_PRESETS=Object.freeze(['dungeon-hall','cathedral','training-arena','meadow-aqueduct','none'])

const BUILDERS={
  'dungeon-hall':createDungeonHall,
  cathedral:createCathedral,
  'training-arena':createTrainingArena,
  'meadow-aqueduct':createMeadowAqueduct,
  none:()=>{
    const group=new T.Group()
    group.name='stage_none'
    return {group,preset:'none',update(){},dispose(){group.removeFromParent()}}
  }
}

export function createStage(stageSpec,opts={}){
  const preset=typeof stageSpec==='string'?stageSpec:(stageSpec?.preset??'none')
  const params=typeof stageSpec==='object'&&stageSpec?stageSpec.params??{}:{}
  const build=BUILDERS[preset]??BUILDERS.none
  return build(params,opts)
}
