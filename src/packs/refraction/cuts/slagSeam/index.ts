import {bodies,copiesOf,slab,stone,volume} from '../../../../core/formKit/index.js'
import {stoneTones} from '../../../../core/matter/stone.js'
import {coal,flecks,footprint,prepare,sheet,shine,skitter,strokePlan} from '../cutKit.js'
import {seam,crown,spraySkin,lift,crust} from './basalt.js'
import {glass,syrup,blade,edge} from './cut.js'
import {ash,rubble,chips,bed,liftOff,plume} from './debris.js'

export const plan=seed=>strokePlan('slagSeam',seed,171)

export default function slagSeam(stage){
  const s=prepare(stage,plan(stage.recipe.seed)),{detail,group,own,roll,uniforms}=s
  Object.assign(uniforms,stoneTones('fire'))
  const n=own.count,span=Math.PI/n
  const chunks=copiesOf(2*n,i=>[[i*span,(i+1)*span,i<n?1:-1,i],
    [roll.next(),roll.next(),roll.next(),roll.range(-1,1)]])
  const basalt=bodies(group,{name:'Basalt round the fissure',geometry:slab({steps:detail.pick(9,5,2),high:.53,bevel:.044}),
    copies:chunks,uniforms,detail,pose:lift,paint:crust})
  const splashes=sheet(s,'Lava thrown up by falling basalt',[38,24,14],[7,4,2],crown,spraySkin,{closed:true,copies:chunks})
  const threads=copiesOf(2*n,i=>[
    [roll.range(.84+.22*own.layout,1.89*own.size)*(i%2?1:-1),roll.range(-.16,.22),roll.range(.48,1.32),roll.range(.049,.151)],
    [roll.next(),roll.next(),roll.next(),roll.range(-1,1)]])
  const molten=sheet(s,'Hot glass between the faces',[14,9,5],[34,21,11],glass,syrup,
    {flat:false,transparent:false,closed:true,copies:threads})
  const cut=sheet(s,'Incision through basalt',[73,46,22],[7,4,2],blade,edge,{copies:copiesOf(9,i=>[
    [i,i?roll.range(0,.068):0,i?roll.range(-.44,.44):0,i?roll.range(.03,.16):.72],
    [roll.next(),roll.next(),roll.next(),roll.next()]])})
  const shards=copiesOf(detail.copies(detail.pick(113,64,23),12),()=>[
    [roll.range(.92,1.86)*roll.sign(),roll.range(-2.51,3.45),roll.range(-.16,.2),roll.sign()],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const gritChips=bodies(group,{name:'Chips of slag',geometry:stone(roll,{detail:detail.pick(1,1,0)}),
    uniforms,detail,copies:shards,pose:rubble,paint:chips})
  const sparks=flecks(s,'Sparks shaken out of the seam',[1570,830,380],ash,coal,{prelude:seam+skitter})
  const char=footprint(s,'Cooling bed of coals',4.26,bed)
  const cinders=flecks(s,'Cinders from the foundry',[720,410,154],liftOff,coal)
  const smoke=volume(group,{name:'Ash from the fallen wheel',centre:[0,1.23,0],radii:[3.67,1.74,3.7],sunk:true,
    uniforms,detail,density:plume,tint:'',steps:[22,16,10],strength:2.6,order:5})
  return t=>{
    smoke.visible=t>=s.hit+1.84&&t<s.duration-.04
    splashes.visible=t>=s.hit+1.48&&t<s.duration-.04
    basalt.visible=char.visible=cinders.visible=t>0&&t<s.duration-.04
    const dt=t-s.hit,up=Math.min(1,t/1.26)*Math.min(1,Math.max(0,2.39-dt))
    cut.visible=dt>-.15&&dt<.54
    molten.visible=sparks.visible=dt>-.08&&dt<2.71
    gritChips.visible=dt>-.08&&t<s.duration-.04
    const heat=Math.min(1,t/.42,(s.duration-t)/1.2)
    shine(s,0,.46+2.17*up,.42,(12+49*Math.exp(-((dt/.19)**2)))*heat)
  }
}
