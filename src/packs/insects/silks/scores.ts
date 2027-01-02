import {score as spoonwing} from './spoonwing/score.js'
import {score as hawkmoth} from './hawkmoth/score.js'
import {score as mayfly} from './mayfly/score.js'
import {score as termite} from './termite/score.js'

function timed({count,...record}){
  const result={...record,element:'Nature',mirror:1,fit:1.61,sort:{type:'growth',role:'ambient'},
    seed:{count,layout:3,direction:true,size:true,path:true,pattern:true,rhythm:true},
    camera:record.camera.map(([t,...rest])=>[t/record.duration,...rest])}
  return result as typeof result & {form:string,duration:number,id:number}
}

export const scores=[spoonwing,hawkmoth,mayfly,termite].map(timed)
