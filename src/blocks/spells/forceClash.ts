import type {BlockFrame} from '../../core/frameTypes.js'
import {Color,Vector3,Vector4} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {blockMeta,smoothstep} from '../shared.js'
import {FIRE,VOLT,sun} from '../../core/formKit/index.js'
import {formAccent} from '../formAccent.js'
import {endsOf,layBetween,release} from './places.js'
import {strandBeam} from './strandBeam.js'

const spots='uniform vec3 hub;uniform float high;vec3 spot(float k,float t){return k<.5?hub:vec3(hub.x,.05,hub.z);}\n'
const where='uniform vec3 hub;uniform vec4 sunNow,moodNow;vec3 sunAt(vec3 eye){return hub+normalize(eye-hub)*.2;}vec4 sunLife(float t){return sunNow;}vec4 sunMood(float t){return moodNow;}\n'
// What the two forces throw sideways, always round the line between them.
// fan: reach, how far it leans to its own side, turns.
const spray=`
uniform vec3 fan;
vec3 wayOf(float v){
  float q=fract(life*cycle*(1.1+.7*trait.y)+trait.x)*1.25-v*.34,e=max(0.,q),a=trait.z*6.2832+fan.z*e*(trait.w-.3)*2.6;
  vec3 x,z;square(axis,x,z);
  return hub+(x*cos(a)+z*sin(a))*(.3+fan.x*pow(e,.8)*(.45+.75*trait.w))*size+axis*fan.y*pow(e,1.6)*(.4+trait.y)+wander(e*1.4+trait.x*9.-life*cycle*.6,seat.w*5.)*wild*.4*e;
}
float powerOf(vec4 seat,vec4 trait,float v){float q=fract(life*cycle*(1.1+.7*trait.y)+trait.x)*1.25-v*.34;return pressed*smoothstep(0.,.06,q)*pow(max(0.,1.-q),1.4);}
`
// What does not get through streams back past the one who casts.
const recoil=`
uniform vec4 tip;
vec3 wayOf(float v){
  float q=fract(life*cycle*(1.5+trait.y)+trait.x)*1.3-v*.30,e=max(0.,q),a=trait.z*6.2832;
  vec3 x,z;square(axis,x,z);
  return tip.xyz+axis*tip.w*e*5.2+(x*cos(a)+z*sin(a))*(.06+1.15*pow(e,.75)*(.35+trait.w))+wander(e*1.7+trait.x*9.-life*cycle*.8,seat.w*5.)*wild*.35*e;
}
float powerOf(vec4 seat,vec4 trait,float v){float q=fract(life*cycle*(1.5+trait.y)+trait.x)*1.3-v*.30;return pressed*.8*smoothstep(0.,.05,q)*pow(max(0.,1.-q),1.2);}
`
// 56. blk-force-clash
// Fire against storm: two beams meet, the place where they meet is fought
// over, swells and throws both forces out to the sides.
defineBlock({
  ...blockMeta('blk-force-clash'),
  build(ctx,params){
    const span=ctx.duration,ends=endsOf(ctx,params),hub={value:new Vector3()},pressed={value:0},R=params.beamRadius
    const side=(palette,style,salt)=>formAccent(ctx,ctx.group,{spots:'uniform float pressed;\n'+spots,style,palette,salt,axis:[1,0,0],colors:{hub,pressed}})
    const left=[ctx.palette[0],params.leftColor,ctx.palette[2]],right=[params.rightShade,params.rightColor,'#eefaff']
    const fire=side(left,FIRE,1),storm=side(right,VOLT,2)
    const beams=([[fire,'clash-beam-left'],[storm,'clash-beam-right']] as const).map(([a,name])=>strandBeam(ctx.group,{name,uniforms:a.uniforms,detail:a.detail,roll:a.roll}))
    const sunNow={value:[0,0,0,0]},moodNow={value:[0,0,-1,0]}
    sun(ctx.group,{roll:fire.roll,where,uniforms:{...fire.uniforms,sunNow,moodNow},detail:fire.detail,order:7,storm:[1.5,1.9,1.6,5]})
    const meets=params.meetAt,reach=params.sphereRadius*3.4,tips=[]
    for(const [a,lean] of [[fire,-1],[storm,1]] as const){
      a.ribbons({name:'Thrown force',count:34,wide:R*.62,wire:.8,rows:[36,22,12],way:spray,extra:{fan:{value:[reach,-lean*-1.5,lean]}},
        fill:(i,n)=>[[0,0,0,i+1],[(i+a.roll.next())/n,a.roll.next(),a.roll.next(),a.roll.next()]]})
      const tip={value:new Vector4(0,0,0,lean)}
      tips.push(tip)
      a.ribbons({name:'Recoil',count:18,wide:R*.20,wire:1,rows:[30,18,10],way:recoil,extra:{tip},
        fill:(i,n)=>[[0,0,0,i+1],[(i+a.roll.next())/n,a.roll.next(),a.roll.next(),a.roll.next()]]})
      const beats=[0,.16,.34,.5,.66,.82].map(f=>meets+f*(.96-meets))
      a.sparks(beats.map((at,i)=>({mode:'burst',spot:0,at,count:46+12*i,span:1.1})),{throwOf:[reach*3.4,.35,5,.22],grain:[.012,.05],stretch:9})
    }
    fire.lights([{kind:'flash',spot:0,at:meets,span:.5,radius:reach,power:1.1},{kind:'ring',spot:0,at:meets,span:.8,radius:reach*1.5,power:.8},
      ...[.3,.55,.78].map(f=>({kind:'ring',spot:0,at:meets+f*(.96-meets),span:.8,radius:reach*(1.2+f),power:.7}))])
    storm.links(Array.from({length:26},(_,i)=>{
      const turn=storm.roll.range(0,6.2832),far=reach*storm.roll.range(.5,1.2)
      return {from:0,to:[storm.roll.range(0,2.4),Math.cos(turn)*far,Math.sin(turn)*far],at:meets+(i+storm.roll.next())/26*(.95-meets),span:storm.roll.range(.14,.32),lift:storm.roll.range(-.4,.4)}
    }).map(l=>({...l,to:[l.to[0],l.to[1]+params.height,l.to[2]]})),{wide:.42})
    const warm=new Color(params.leftColor).getHex(),cold=new Color(params.rightColor).getHex(),place=new Vector3(),v=new Vector3()
    return {
      update(t,extra:BlockFrame={}){
        const p=t/span,met=smoothstep(meets-.10,meets,p),on=smoothstep(0,.03,p)*(1-smoothstep(.95,1,p)),press=smoothstep(meets,.96,p)
        ends.read(extra.tScene??t)
        // First one gains ground, then the other, faster and faster.
        const s=(p-meets)*span,sway=met*params.struggle*(Math.sin(s*2.9)*.7+Math.sin(s*7.3)*.18*press),ratio=params.clashRatio+sway
        hub.value.lerpVectors(ends.start,ends.end,ratio)
        ;[ends.start,ends.end].forEach((p,i)=>tips[i].value.set(p.x,p.y,p.z,tips[i].value.w))
        const shake=.05*press*press
        hub.value.y+=Math.sin(s*61)*shake
        hub.value.z+=Math.sin(s*53+1)*shake
        const front=smoothstep(.015,meets,p),thick=R*(.38+.62*press)
        beams[0].uniforms.uSpan.value=layBetween(beams[0].mesh,ends.start,hub.value)
        beams[1].uniforms.uSpan.value=layBetween(beams[1].mesh,ends.end,hub.value)
        beams[0].set(thick*.42,front,1,on*params.intensity)
        beams[1].set(thick*.42,front,1,on*params.intensity)
        pressed.value=met*on*(.55+.6*press)
        const swell=params.sphereRadius*(.16+.84*press**1.5)*(1+.05*Math.sin(s*24)*press)
        sunNow.value=[swell,met*on,met,0]
        moodNow.value=[0,.10+.16*press**4,-1,.5+.8*press]
        for(const a of [fire,storm])a.tick(Math.min(t,span*.9999))
        ctx.group.localToWorld(place.copy(hub.value))
        if(on<.02)return
        ctx.emitLight({color:warm,position:v.lerpVectors(ends.from,place,.14).toArray(),intensity:(4+6*press)*on*(.4+.6*met),distance:18})
        ctx.emitLight({color:cold,position:v.lerpVectors(ends.to,place,.14).toArray(),intensity:(4+6*press)*on*(.4+.6*met),distance:18})
        ctx.emitLight({color:0xffe6c4,position:place.toArray(),intensity:(4+16*press)*on*met,distance:26})
      },
      dispose:release(ctx,fire,storm)
    }
  }
})
