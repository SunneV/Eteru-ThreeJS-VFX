import {copiesOf} from '../../../../core/formKit/index.js'
import {footprint,shine,strokePlan} from '../cutKit.js'
import {spray,water,waterSheet} from '../water.js'
import {sweep,skim,firstWash,returnCut,plume,hook,edge,drifting} from './strokes.js'
import {wave,roller,wall,foot,foamFoot,crestBody,breakingLip,fingers,foam,breakup} from './breaker.js'
import {flood,froth,tide} from './shallows.js'

export const plan=seed=>strokePlan('backwash',seed,227)

export default function backwash(stage){
  const s=water(stage,plan(stage.recipe.seed)),{own,roll}=s
  const lines=copiesOf(4,i=>[[i?roll.range(-1.43,1.31):0,i?0.31:2.08,0,0],[0,0,0,0]])
  const first=waterSheet(s,'Forehand through the shallows',[114,67,36],[8,5,3],skim,firstWash,{copies:lines})
  const layers=copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])
  const crest=waterSheet(s,'Hollow back of the breaker',[54,34,19],[83,52,29],roller,wall,{copies:layers})
  const rollOver=waterSheet(s,'Rolling lip over the hollow',[67,38,19],[15,9,5],crestBody,breakingLip)
  const heel=waterSheet(s,'Foam against the foot of the wave',[55,32,17],[16,8,4],foot,foamFoot)
  const fringe=copiesOf(own.count*2,i=>[
    [((i+roll.next())/own.count-1)*.96,roll.range(.089,.33),roll.range(-.16,.22),roll.range(0,6)],
    [roll.range(-1,1),roll.next(),roll.next(),roll.range(-1,1)]])
  const lip=waterSheet(s,'Curls torn from the crest',[6,5,3],[57,32,17],fingers,foam,{copies:fringe})
  const combs=copiesOf(own.count*3,()=>[
    [roll.range(-1.65,1.65),roll.range(.13,.74),roll.range(1.29,4.1),roll.range(0,.14)],
    [roll.next(),roll.next(),roll.next(),roll.next()]])
  const counter=waterSheet(s,'Spilling crown of the return cut',[31,19,10],[6,4,2],returnCut,plume,{copies:combs})
  const hooks=copiesOf(4,i=>[[i?roll.range(-1.06,1.14):0,i?0.13:.85,roll.range(0,6),0],[0,0,0,0]])
  const blade=waterSheet(s,'The return stroke breaks free',[67,40,26],[8,5,3],hook,edge,{copies:hooks})
  const mist=spray(s,'Spindrift peeled off the lip',[2920,1510,580],sweep+wave,drifting)
  const collapse=spray(s,'Secondary spray from the falling crest',[1390,691,304],wave,breakup)
  const bore=waterSheet(s,'Breaking ridge across the shallows',[90,51,29],[17,11,5],flood,froth)
  const pool=footprint(s,'Whitewater on the shallows',5.38,tide)
  return t=>{
    const dt=t-s.hit,flow=Math.min(1,t/.49,(s.duration-t)/1.52)
    collapse.visible=dt>.34&&dt<1.85
    bore.visible=dt>.09&&dt<2.28
    pool.visible=t>0&&t<s.duration-.04
    mist.visible=t>.23&&dt<1.78
    first.visible=t>0&&t<2.24
    crest.visible=t>=.69&&t<4.64
    rollOver.visible=t>1.09&&t<3.36
    heel.visible=t>=.75&&t<4.54
    lip.visible=t>=.81&&t<4.29
    counter.visible=dt>0&&dt<1.26
    blade.visible=dt>0&&dt<.83
    shine(s,-1.67*own.direction*Math.exp(-(((t-1.56)/.65)**2)),.36+1.89*Math.exp(-(((t-2.09)/.47)**2)),0,
      flow*(9+27*Math.exp(-((dt/.15)**2))))
  }
}
