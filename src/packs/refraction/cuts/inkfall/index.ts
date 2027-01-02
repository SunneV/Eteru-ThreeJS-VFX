import {NormalBlending} from 'three'
import {copiesOf} from '../../../../core/formKit/index.js'
import {flecks,footprint,grains,prepare,sheet,shine,strokePlan} from '../cutKit.js'
import {stroke,dryBrush,bead,glossInk,drip,glossDrip} from './brush.js'
import {fling,stain,pool,spill,spatter,settled,bleeding,pigment} from './splatter.js'

export const plan=seed=>strokePlan('inkfall',seed,137)

export default function inkfall(stage){
  const s=prepare(stage,plan(stage.recipe.seed)),{own,roll}=s
  const lines=own.count+1
  const copies=copiesOf(2*lines,i=>{
    const hair=i%lines!==0
    return [[Math.floor(i/lines),hair?roll.sign()*roll.range(.67,1.42):0,hair?roll.range(.035,.12):1,hair?0.86:1],
      [Number(hair),hair?roll.range(.003,.051):0,roll.next(),roll.next()]]
  })
  const strokes=sheet(s,'Dry brush and split bristles',[124,78,43],[10,6,3],stroke,dryBrush,{copies})
  const tip=sheet(s,'Bead held by the tip',[22,16,10],[14,9,6],bead,glossInk,{flat:false,transparent:false,closed:true})
  const splashes=copiesOf(own.count*3,()=>[
    [roll.range(-2.44,2.44),roll.range(1.,3.7),roll.range(1.72,4.78),roll.range(0,.068)],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const fan=sheet(s,'Cinnabar on the upswing',[24,16,9],[4,3,2],fling,stain,{copies:splashes})
  const counts=[960,580,230],drops=grains(s,counts)
  const flying=flecks(s,'Flying ink',counts,spatter,pigment,{copies:drops,prelude:spill,blending:NormalBlending,stretch:1.75})
  const spots=sheet(s,'Ink spotted on the ground',[1,1,1],[1,1,1],settled,bleeding,{copies:drops,order:2})
  const hanging=copiesOf(own.count+4,(i,n)=>{
    const anchor=.22+.49*(i+roll.next())/n
    return [[anchor,roll.range(-.51,.29),roll.range(.049,.109),.84+anchor+roll.range(.29,.83)],
      [roll.next(),roll.next(),roll.next(),roll.next()]]
  })
  const tears=sheet(s,'Ink leaving the loaded bristles',[12,9,6],[20,14,10],drip,glossDrip,
    {flat:false,closed:true,copies:hanging})
  const poolMark=footprint(s,'Ink sinking into the ground',5.1,pool)
  return t=>{
    strokes.visible=t>.16&&t<s.hit+1.64
    tip.visible=t>.01&&t<s.hit+.079
    fan.visible=t>s.hit&&t<s.hit+.91
    flying.visible=t>.19&&t<s.hit+1.58
    tears.visible=t>.48&&t<s.duration-.14
    poolMark.visible=t>0&&t<s.duration-.04
    spots.visible=t>.19&&t<s.duration-.04
    const k=Math.max(0,Math.min(1,(t-.16)/1.4)),a=-Math.PI*.5+(k*k*(3-2*k)-.294*Math.min(1,Math.max(0,(t-1.54)/.33)))*(5.74-.28*own.layout)
    const hold=Math.min(1,Math.max(0,(stage.hit-t)/.35)),hit=Math.exp(-(((t-stage.hit)/.19)**2))
    shine(s,own.direction*(1.88*Math.cos(a)-.69)*hold,.4+(1.94+1.75*Math.sin(a))*hold,0,
      7*hold*Math.min(1,t*3)+23*hit+4*(1-hold)*Math.min(1,(s.duration-t)/1.8))
  }
}
