import {Color,Vector3} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {blockMeta,smoothstep} from '../shared.js'
import {FIRE,VOLT,sun} from '../../effects/formKit/index.js'
import {floorFrame,formAccent} from '../formAccent.js'
import {release} from './places.js'

const spots='uniform float high;vec3 spot(float k,float t){return k<.5?vec3(0.,high,0.):vec3(0.,.05,0.);}\n'
const where='uniform float high;uniform vec4 sunNow,moodNow;vec3 sunAt(vec3 eye){return vec3(0.,high,0.);}vec4 sunLife(float t){return sunNow;}vec4 sunMood(float t){return moodNow;}\n'
// 58. blk-nova-burst
// The end of a small sun: it draws in, lets go of all it holds and cools in
// torn fire. A cold force can burst out of it together with the fire.
defineBlock({
  ...blockMeta('blk-nova-burst'),
  build(ctx,params){
    const span=ctx.duration,R=params.radius,{frame,high,update}=floorFrame(ctx,params.ground),later=s=>s/span,go=params.drawIn/span,after=s=>go+later(s)
    const sunNow={value:[0,0,0,0]},moodNow={value:[0,0,-1,0]},fire=formAccent(ctx,frame,{spots,style:FIRE,colors:{high}}),all=[fire]
    sun(frame,{roll:fire.roll,where,uniforms:{...fire.uniforms,sunNow,moodNow},detail:fire.detail,order:6,storm:[1.5,2.2,1.6,5]})
    if(go)fire.ribbons({name:'Drawn in',spot:0,at:[go*.6,go*.8,go],span:Math.max(.12,params.drawIn*.9),count:34,wide:R*.10,way:'inward',coil:[R*1.6,.7,.8,0]})
    fire.ribbons({name:'Torn fire',spot:0,at:[after(0),after(.05),after(.12)],span:1.25,count:44,wide:R*.30,wire:.35,way:'outward',coil:[R*1.35,.7,.99,.6]})
    fire.ribbons({name:'Lances',spot:0,at:after(0),span:.7,count:26,wide:R*.05,way:'outward',coil:[R*2.4,.15,.99,.2]})
    fire.dome({spot:0,at:[after(.01),after(.13)],span:.95,radius:[R*2.3,R*1.6],tall:1,whole:true})
    fire.crown({spot:1,at:[after(.05)],span:1.25,bells:[[1.55,R*1.5,.2],[1.25,R*1.1,.9],[.8,R*.7,1.6]]})
    fire.firecloud({spot:0,at:[after(0),after(.06),after(.14)],span:Math.min(3.4,span*.75),count:30,push:[R*1.05,R*.75,R*.56]})
    fire.firecloud({name:'Fire on the floor',spot:1,at:[after(.10),after(.2)],span:Math.min(2.6,span*.6),count:16,push:[R*1.9,R*.35,R*.36],dense:.8})
    fire.lights([
      {kind:'flash',spot:0,at:after(-.02),span:.5,radius:R*2.1,power:1.5},{kind:'flash',spot:0,at:after(.06),span:.9,radius:R*1.2,power:1.2},
      {kind:'ring',spot:0,at:after(0),span:1.0,radius:R*3,power:1.1},{kind:'ring',spot:1,at:after(.05),span:1.5,radius:R*3.4,power:1.2},{kind:'ring',spot:1,at:after(.24),span:1.5,radius:R*2.3,power:.8,drag:.8},
      {kind:'glow',spot:1,at:after(.02),span:span*.7,radius:R*2.6,power:1.5}])
    fire.sparks([
      {mode:'burst',spot:0,at:after(0),count:420,span:Math.min(2.6,span*.6)},{mode:'burst',spot:0,at:after(.11),count:220,span:Math.min(3.2,span*.7)},
      {mode:'rise',spot:1,at:after(.4),count:120,span:span*.7}],
      {throwOf:[R*4.4,.95,6.2,.34],airOf:[R*1.5,R*1.6,1,R*.2],grain:[.018,.05+R*.008],stretch:10})
    if(params.cold){
      const c=new Color(params.cold),storm=formAccent(ctx,frame,{spots,style:VOLT,salt:5,palette:[c.clone().multiplyScalar(.22),c,c.clone().lerp(new Color('#ffffff'),.8)].map(x=>'#'+x.getHexString()),colors:{high}})
      storm.links(Array.from({length:30},()=>{
        const turn=storm.roll.range(0,6.2832),tilt=storm.roll.range(-.7,1.1),far=R*storm.roll.range(.9,2.3)
        return {from:0,to:[Math.cos(turn)*Math.cos(tilt)*far,Math.max(.05,params.height+Math.sin(tilt)*far),Math.sin(turn)*Math.cos(tilt)*far],at:after(storm.roll.next()**2*1.1),span:storm.roll.range(.16,.42),lift:storm.roll.range(-.4,.6)}
      }),{wide:.5})
      storm.ribbons({name:'Cold lances',spot:0,at:[after(.02),after(.09)],span:.95,count:22,wide:R*.08,way:'outward',coil:[R*2.1,.5,.99,.3]})
      storm.sparks([{mode:'burst',spot:0,at:after(.03),count:200,span:2}],{throwOf:[R*4.8,.9,5.4,.3],grain:[.014,.045],stretch:9})
      all.push(storm)
    }
    const color=new Color(ctx.palette[1]).lerp(new Color(ctx.palette[2]),.35).getHex(),at=new Vector3()
    return {
      update(t){
        const s=t-params.drawIn,drawn=smoothstep(0,params.drawIn,t)
        update()
        if(s<0){
          sunNow.value=[R*.34*(1-.62*drawn),1,1-drawn*.6,0]
          moodNow.value=[0,.12+.30*drawn,-1,.6*drawn]
        }else{
          const wide=1-Math.exp(-5.2*s),cool=smoothstep(.10,.75,s)
          sunNow.value=[R*(.14+.62*wide),Math.exp(-3.2*Math.max(0,s-.12)),1,.9*cool]
          moodNow.value=[0,.50*Math.exp(-7*s),s,1.1*Math.exp(-2*s)]
        }
        for(const a of all)a.tick(Math.min(t,span*.9999))
        ctx.group.getWorldPosition(at)
        const light=s<0?.5+drawn:5*Math.exp(-4.2*s)+1.1*Math.exp(-.9*s)
        ctx.emitLight({color,position:at.toArray(),intensity:(4+R*3.4)*light*params.intensity,distance:14+R*7})
      },
      dispose:release(ctx,...all)
    }
  }
})
