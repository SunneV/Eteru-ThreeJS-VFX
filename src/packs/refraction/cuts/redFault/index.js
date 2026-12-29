import {DoubleSide} from 'three'
import {bodies,copiesOf,dice,splintered,volume} from '../../../../core/formKit/index.js'
import {gritTile} from '../../../../core/matter/grit.js'
import {coal,flecks,footprint,prepare,sheet,shine,skitter,strokePlan} from '../cutKit.js'
import {forge} from './forge.js'
import {bridge,draught,dropPower,dropTime,haul,slag,temper} from './haul.js'
import {surge,flame,tread,cinders,sparks} from './sweeps.js'
import {bladePose,bladeSkin} from './blade.js'
import {fault,scar,fork,fissure,geyser,blaze,smoke,spray} from './fissures.js'
import {glass,ruby} from './glass.js'

export const plan=seed=>strokePlan('redFault',seed,149)

function forgeFronts(s){
  const r=dice(s.recipe.seed,394)
  const {group,detail,uniforms,hit}=s
  const tracks=copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]])
  const copies=copiesOf(12,i=>{
    const rank=i>>1
    const width=rank?(.16+.047*rank)*(rank%2?1:-1):0
    return [[i%2?1:-1,width,rank?r.range(.39,.97):1.24,r.range(0,23)],
      [r.next(),r.next(),r.next(),rank?r.next():1]]
  })
  const raw=forge(s)
  const sword=bodies(group,{name:'Shattered ruby blade',geometry:raw.geometry,side:DoubleSide,
    detail,uniforms,pose:bladePose,paint:bladeSkin})
  const scorch=sheet(s,'Coals on opposed tracks',[82,53,28],[10,6,3],tread,cinders,{copies:tracks,order:1})
  const heads=sheet(s,'Scarlet fire digging up the blade',[59,36,21],[14,9,5],surge,flame,{copies})
  const flight=sheet(s,'Heat peeling from rising glass',[31,21,11],[6,4,2],bridge,slag,{copies:raw.copies})
  const edge=sheet(s,'Fire on the welded edges',[14,9,5],[11,7,3],draught,temper,{copies:raw.edges})
  const embers=flecks({...s,roll:r},'Shavings of the two fronts',[1390,741,296],sparks,coal,{prelude:haul+skitter})
  return t=>{
    sword.visible=t>0&&t<hit+1.63
    scorch.visible=t>.013&&t<2.53
    heads.visible=t>.058&&t<1.78
    flight.visible=t>.12&&t<2.21
    edge.visible=t>1.49&&t<hit+.15
    embers.visible=t>.061&&t<2.51
  }
}

function rupture(s){
  const {group,roll,detail,own,uniforms}=s
  const burnMark=footprint(s,'Fire in the four faults',5.55,scar)
  const fire=sheet(s,'Flaring lips of the cut',[60,32,18],[9,5,3],geyser,blaze,{copies:copiesOf(8,i=>[
    [i%4,roll.range(4.2,5.1),i<4?0:.094,i<4?-.24:.24],[roll.next(),roll.next(),roll.next(),roll.range(0,6)]])})
  const plates=copiesOf(4*own.count,i=>{
    const offset=(Math.floor(i/4)+roll.range(.28,.92))/own.count
    return [[i%4,.17+offset*4.46,roll.range(0,.072),roll.range(1.38,3.41)*own.size],[roll.next(),roll.next(),roll.sign(),roll.next()]]
  })
  const crystals=bodies(group,{name:'Glass heaved up by the cross',geometry:splintered(roll,{sides:detail.pick(8,6,4),radius:.31}),
    detail,uniforms,copies:plates,pose:glass,paint:ruby})
  const forks=sheet(s,'Radial cracks around each glass tooth',[26,15,8],[4,2,1],fork,fissure,{copies:plates,order:2})
  const ejecta=flecks(s,'Sparks thrown from the four arms',[1370,740,260],spray,coal,{prelude:fault+skitter,stretch:4.5})
  const plume=volume(group,{name:'Soot lifted by the plunge',centre:[0,1.48,0],radii:[2.78,1.93,2.78],sunk:true,
    uniforms:{...uniforms,uGrit:{value:gritTile()}},detail,density:smoke,tint:'',steps:[22,16,9],strength:1.75,order:4})
  return t=>{
    plume.visible=t>=s.hit&&t<s.hit+1.92
    burnMark.visible=crystals.visible=ejecta.visible=t>=s.hit&&t<s.duration-.04
    forks.visible=t>s.hit+.07&&t<s.duration-.04
    fire.visible=t>=s.hit&&t<s.hit+1.06
  }
}

export default function redFault(stage){
  const s=prepare(stage,plan(stage.recipe.seed))
  const assemble=forgeFronts(s),burst=rupture(s)
  return t=>{
    assemble(t)
    burst(t)
    const after=t-stage.hit,burn=Math.max(0,Math.min(1,(stage.duration-.04-t)/1.21))
    const rise=Math.max(0,Math.min(1,(t-.91)/.94)),fall=Math.max(0,Math.min(1,1+after/dropTime))**dropPower
    const ready=Math.exp(-(((t-1.87)/.22)**2))
    const heat=after>=0?(8+33*Math.exp(-4.4*after))*burn:(4+9*rise+8*ready)*Math.min(1,t*5.7)
    // The first track lights up alone. The light moves to the centre
    // as the two fronts draw level, then follows the blade down.
    const lead=Math.max(0,1-t/.69)**2
    const x=-(2.76+.27*s.own.size)*lead+.27*rise*(1-fall)*s.own.direction
    const z=(1.28+.29*s.own.layout)*lead*s.own.direction
    shine(s,x,.54+rise*(1-fall)*2.46,z,heat)
  }
}
