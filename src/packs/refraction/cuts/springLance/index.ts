import {FrontSide} from 'three'
import {copiesOf} from '../../../../core/formKit/index.js'
import {footprint,shine,strokePlan} from '../cutKit.js'
import {spray,water,waterSheet} from '../water.js'
import {current,jet,pressurized,rope,threads,beads} from './current.js'
import {sink,intakeFoam,well,source,roots,intake} from './source.js'
import {fan,curtain,peel,peelSkin,runOff,streak,kick,backsplash,mist,wetTrail} from './bank.js'

export const plan=seed=>strokePlan('springLance',seed,205)

export default function springLance(stage){
  const s=water(stage,plan(stage.recipe.seed)),{own,roll}=s
  const cells=copiesOf(own.count,i=>[
    [(i+roll.range(-.16,.16))*Math.PI*2/own.count,roll.range(1.13,1.86),0,0],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const tubes=waterSheet(s,'Water drawn into the spring',[13,9,5],[49,27,17],roots,intake,{closed:true,side:FrontSide,copies:cells})
  const swirl=waterSheet(s,'Rotating intake at the spring',[85,47,23],[16,8,5],sink,intakeFoam,{closed:true})
  const core=waterSheet(s,'Gathering pressure',[52,32,18],[36,24,12],well,source,{closed:true,side:FrontSide})
  const stream=waterSheet(s,'Unbroken water column',[32,21,12],[141,86,47],jet,pressurized,{closed:true,side:FrontSide})
  const winding=copiesOf(own.count,i=>[
    [i*Math.PI*2/own.count,roll.range(12,21)*own.path,roll.range(.17,.33),roll.range(0,6)],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const twist=waterSheet(s,'Pulled strands',[9,6,4],[114,74,37],rope,threads,{closed:true,copies:winding,side:FrontSide})
  const skirt=waterSheet(s,'Spray curling round the hit',[138,85,42],[28,19,10],fan,curtain,{closed:true})
  const curls=copiesOf(own.count*2,i=>[
    [i*Math.PI/own.count,roll.range(.17,.61),roll.range(-1.79,-.56),roll.range(0,.15)],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const fringe=waterSheet(s,'Thin tongues turned back by the bank',[9,6,3],[38,23,13],peel,peelSkin,{copies:curls})
  const drift=spray(s,'Shear droplets',[1500,830,325],current,beads)
  const drops=spray(s,'Drops thrown past the bank',[2540,1270,655],current,mist)
  const runoff=copiesOf(own.count,(i,n)=>[
    [2.*(i+.5)/n-1.,roll.range(-3.14,3.14),roll.range(.22,.48),roll.range(.016,.14)],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const fall=waterSheet(s,'Water running down the bank',[8,6,3],[28,18,11],runOff,streak,{copies:runoff})
  const spindrift=spray(s,'Spray lifted by the falling water',[840,490,139],kick,backsplash)
  const pools=footprint(s,'Pools at the ends of the run',8.55,wetTrail)
  return t=>{
    const f=Math.min(1,Math.max(0,(t-1.43)/.65)),dt=t-s.hit
    const light=Math.min(1,t/.85,(s.duration-t)/1.31)
    pools.visible=t>0&&t<s.duration-.04
    fall.visible=dt>.016&&dt<2.93
    spindrift.visible=dt>.39&&dt<2.69
    tubes.visible=t>.05&&t<3.57
    swirl.visible=t>.04&&t<3.5
    core.visible=t>.04&&t<3.45
    drift.visible=t>1.43&&t<4.41
    drops.visible=dt>0&&dt<2.82
    stream.visible=twist.visible=t>1.43&&t<3.81
    skirt.visible=t>=s.hit&&t<4.49
    fringe.visible=dt>0&&dt<2.31
    const tip=f*(.46+.54*f),spill=Math.min(1,Math.max(0,(t-3.54)/.81))
    const y=1.64+Math.sin(tip*Math.PI)*(.54+.53*own.layout)-spill*1.35
    shine(s,-5.35+10.7*tip-1.35*spill,y,.07,
      light*(8+20*Math.exp(-((dt/.19)**2))+21*Math.exp(-(((dt-.88)/.17)**2))))
  }
}
