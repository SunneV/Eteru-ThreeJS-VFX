import {Color,Vector3} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {blockMeta,smoothstep} from '../shared.js'
import {FIRE,sun} from '../../effects/formKit/index.js'
import {floorFrame,formAccent} from '../formAccent.js'
import {release} from './places.js'

const spots='uniform float high;vec3 spot(float k,float t){return vec3(0.,high,0.);}\n'
const where='uniform float high;uniform vec4 sunNow,moodNow;vec3 sunAt(vec3 eye){return vec3(0.,high,0.);}vec4 sunLife(float t){return sunNow;}vec4 sunMood(float t){return moodNow;}\n'
// 51. blk-sun-orb
// A small sun is wound up out of threads of fire: it boils, throws loops and
// grows with every beat. `feed` lets it drain into the spell that follows.
defineBlock({
  ...blockMeta('blk-sun-orb'),
  build(ctx,params){
    const span=ctx.duration,R=params.radius,{frame,high,update}=floorFrame(ctx,params.ground)
    const sunNow={value:[0,0,0,0]},moodNow={value:[0,0,-1,0]}
    const a=formAccent(ctx,frame,{spots,style:FIRE,colors:{high}})
    sun(frame,{roll:a.roll,where,uniforms:{...a.uniforms,sunNow,moodNow},detail:a.detail,order:6,storm:[1.1,params.storm*1.15,1.5,3.4]})
    const grown=params.growTime/span
    a.ribbons({name:'Wound fire',spot:0,at:[grown*.35,grown*.6,grown*.85,grown],span:grown*.7,count:30,wide:R*.34,way:'inward',coil:[R*4.4,1.1,.7,.1],spread:grown*.12})
    a.orbits({name:'Threads',count:7,wide:R*.10,radius:R*1.55,tilt:1.4,length:.4,speed:[.7,1.3],during:[grown*.5,.97],power:.8})
    a.sparks([
      ...[.3,.6,.95].map(f=>({mode:'gather',spot:0,at:grown*f,count:44,span:Math.min(.9,grown*span*.5)})),
      {mode:'shed',spot:0,at:[grown*.5,.96],count:70,span:1.1}
    ],{pullOf:[R*4.6,.6,.8,0],shedOf:[R*2.4,.9,1.2,.3],grain:[.009,.014+R*.02],stretch:7})
    const color=new Color(ctx.palette[1]).lerp(new Color(ctx.palette[2]),.3).getHex(),at=new Vector3()
    return {
      update(t){
        const p=t/span,s=t,up=smoothstep(0,grown,p),out=1-smoothstep(.93,1,p)
        // It takes every load with a beat.
        const beat=Math.exp(-7*((s*2.1)%1))*(1-smoothstep(grown,grown+.1,p))*.10,feed=params.feed*smoothstep(.55,1,p)
        const r=R*(.10+.90*up**1.35)*(1+beat)*(1-.55*feed)*(.4+.6*out)
        update()
        sunNow.value=[r,smoothstep(0,.05,p)*out,smoothstep(grown*.3,grown,p),0]
        moodNow.value=[0,.12+.22*beat*2+.10*feed,-1,.45+.35*beat*8+.5*feed]
        a.tick(Math.min(t,span*.9999))
        ctx.group.getWorldPosition(at)
        ctx.emitLight({color,position:at.toArray(),intensity:(2+R*7.5)*up*out*params.intensity*(1+beat*2),distance:9+R*8})
      },
      dispose:release(ctx,a)
    }
  }
})
