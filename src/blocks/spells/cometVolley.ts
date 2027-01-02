import type {BlockFrame} from '../../core/frameTypes.js'
import {AdditiveBlending,Color,Vector3,Vector4} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {contactPattern,planeRotation} from '../contactPlane.js'
import {blockMeta,resolvePoint,toLocalVec} from '../shared.js'
import {FIRE,FROST,SOFT,VOLT,copiesOf,surface} from '../../core/formKit/index.js'
import {formAccent} from '../formAccent.js'
import {release} from './places.js'

const SHOTS=12
// shots: moment of the hit (0 to 1), seconds of the flight, angle of its bend,
// size. `bend` is how wide the way swings out, how often it winds, how late
// it turns in and how far the shots scatter.
const flight=`
uniform vec3 muzzle[${SHOTS}],goal[${SHOTS}];
uniform vec4 shots[${SHOTS}],bend;
vec3 flightOf(int i,float q){
  vec3 a=muzzle[i],d=goal[i]-a,x,z,y=normalize(d+1e-5);
  square(y,x,z);
  float e=clamp(q,0.,1.),wide=pow(max(0.,sin(3.1416*pow(e,bend.z))),.85),t=shots[i].z+bend.y*6.2832*e;
  return a+d*e+(x*cos(t)+z*sin(t))*wide*bend.x*(.55+.45*fract(shots[i].z*3.7))+vec3(0.,wide*bend.w,0.);
}
float gone(int i,float t){return 1.-(shots[i].x-t)*cycle/shots[i].y;}
vec3 spot(float k,float t){
  int i=int(k+.5);
  if(i>=${SHOTS})return goal[i-${SHOTS}];
  float q=clamp(gone(i,t),0.,1.);
  return flightOf(i,q*(.72+.28*q));
}
`
// Tails: a broad torn one, two hot wires that wind about it. lane: length,
// how far they stand off, turns.
const tail=`
uniform vec3 lane;uniform float calm;
float cameTo(float k,float v){float q=clamp(gone(int(k+.5),life),0.,1.6),e=q*(.72+.28*q);return e-v*lane.x;}
vec3 wayOf(float v){
  int i=int(seat.x+.5);
  float e=min(1.,cameTo(seat.x,v)),a=trait.x*6.2832+lane.z*6.2832*v-life*cycle*7.*turn;
  vec3 p=flightOf(i,max(0.,e)),y=normalize(goal[i]-muzzle[i]+1e-5),x,z;square(y,x,z);
  return p+(x*cos(a)+z*sin(a))*lane.y*seat.y*smoothstep(0.,.25,v)*(1.-.4*v)+wander(e*2.3+trait.y*7.,seat.w*3.)*wild*calm*.05*v;
}
float powerOf(vec4 seat,vec4 trait,float v){float q=cameTo(seat.x,v),w=gone(int(seat.x+.5),life);return smoothstep(-.02,.05,q)*step(q,1.02)*smoothstep(1.55,1.05,w)*step(0.,w);}
`
// The head: a splinter of ice or a seed of light, drawn along its way.
const head=`
uniform float grain1,needle;
vec3 surface(vec2 u){
  float w=gone(int(seat.x+.5),life);
  if(w<=0.||w>=1.)return vec3(0.);
  vec3 p=spot(seat.x,life),go=normalize(p-spot(seat.x,life-.004/cycle*2.)+1e-5),side=normalize(cross(go,eyePoint()-p)+1e-5);
  float s=grain1*seat.z*smoothstep(0.,.12,w);
  return p+side*(u.x-.5)*2.*s+go*(u.y-.72)*2.*s*mix(1.6,6.4,needle);
}
`
const headPaint=`
uniform float needle,life,pattern;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  vec2 q=vec2(h.uv.x*2.-1.,h.uv.y);
  float taper=q.y>.72?(1.-q.y)/.28:pow(q.y/.72,.8),x=abs(q.x)/max(.02,taper*.42),facet=step(0.,q.x)*.35+.35*step(.5,fract(q.y*3.+q.x*.8+h.trait.x));
  float ice=smoothstep(1.,.9,x)*(.35+facet)+exp(-q.x*q.x*160.)*taper+smoothstep(.72,1.,x)*smoothstep(1.05,.98,x)*.9;
  float seed=exp(-dot(vec2(q.x*2.6,(q.y-.72)*3.2),vec2(q.x*2.6,(q.y-.72)*3.2))*2.4);
  float light=mix(seed*1.5,ice*step(x,1.05)+.35*seed,needle);
  if(light<.01)discard;
  vec3 lamp=mix(mix(body,glow,.45),vec3(1.),.8*smoothstep(.7,1.5,light))*(.6+.7*light),cold=mix(mix(deep*1.6,body,smoothstep(.1,.6,light)),glow,smoothstep(.65,1.35,light))*(.35+.55*light);
  return vec4(mix(lamp,cold,needle),min(1.,light));
}
`
const styles={fire:FIRE,light:FIRE,frost:FROST,volt:VOLT,wind:SOFT}
// 53. blk-comet-volley
// Shots that leave the hand where it is at their own moment, swing out and
// close in. Each one draws a torn tail and ends in its own small hit.
defineBlock({
  ...blockMeta('blk-comet-volley'),
  build(ctx,params){
    const span=ctx.duration,plan=contactPattern(params).slice(0,SHOTS),turned=planeRotation(ctx.T,params.yaw,params.pitch??0),frost=params.matter==='frost'
    const triple=()=>({value:Array.from({length:SHOTS},()=>new Vector3())}),muzzle=triple(),goal=triple()
    const shots={value:Array.from({length:SHOTS},()=>new Vector4(9,1,0,1))},bend={value:new Vector4(params.swing,params.winding,params.late,params.lift)}
    const a=formAccent(ctx,ctx.group,{spots:flight,style:styles[params.matter],axis:new Vector3(0,0,1).applyQuaternion(turned).toArray(),colors:{muzzle,goal,shots,bend}})
    plan.forEach(({at},i)=>shots.value[i].set(at,Math.min(params.flight*a.roll.range(.88,1.12),at*span*.98),a.roll.range(-.5,.5)+i*2.39996,a.roll.range(.8,1.2)))
    const n=plan.length,W=params.radius,launch=i=>plan[i].at-shots.value[i].y/span
    const strand=(name,count,wide,off,length,wire,turns)=>a.ribbons({name,count:n*count,wide,wire,rows:[36,22,12],way:tail,extra:{lane:{value:[length,off,turns]},calm:{value:frost?.25:1}},
      fill:i=>[[i%n,count>1?1:0,0,i+1],[(Math.floor(i/n)+a.roll.next()*.5)/count,a.roll.next(),a.roll.range(.5,1),a.roll.next()]]})
    strand('Tails',1,W*(frost?1.25:3.0),0,params.trailLength,frost?.5:.6,0)
    strand('Wires',2,W*(frost?.42:1.1),W*(frost?1.3:2.4),params.trailLength*1.25,1,2.2)
    surface(ctx.group,{name:'Heads',columns:1,rows:1,copies:copiesOf(n,i=>[[i,0,shots.value[i].w,0],[a.roll.next(),a.roll.next(),0,0]]),
      uniforms:{...a.uniforms,grain1:{value:W*(frost?2.7:2.6)},needle:{value:frost?1:0}},detail:a.detail,shape:'uniform float life;\n'+a.at+head,paint:headPaint,transparent:true,blending:AdditiveBlending,order:7})
    const force=params.power
    a.lights([
      ...plan.map((_,i)=>({kind:'bead',spot:i,at:launch(i),span:shots.value[i].y,radius:W*9,power:.75})),
      ...plan.map((_,i)=>({kind:'flash',spot:0+i,at:Math.max(.001,launch(i)),span:.26,radius:W*11,power:.6})),
      ...plan.flatMap(({at},i)=>[{kind:'flash',spot:SHOTS+i,at,span:.4,radius:W*17*force,power:.85*force},{kind:'ring',spot:SHOTS+i,at,span:.5,radius:W*18*force,power:.6*force}])
    ])
    a.sparks([
      ...plan.map(({at},i)=>({mode:'shed',spot:i,at:[launch(i)+.004,at],count:18,span:.8})),
      ...plan.map(({at},i)=>({mode:'burst',spot:SHOTS+i,at,count:34*force,span:.9}))
    ],{throwOf:[W*70*force,.85,6,.22],shedOf:[.7,.2,.9,.4],grain:[.007,.012+W*.14],stretch:8})
    const color=new Color(ctx.palette[1]).lerp(new Color(ctx.palette[2]),.3).getHex(),v=new Vector3(),w=new Vector3(),world=Array.from({length:SHOTS},()=>[new Vector3(),new Vector3()])
    return {
      update(t,extra:BlockFrame={}){
        const scene=extra.tScene??t,p=t/span,when=extra.when??(local=>scene-t+local)
        plan.forEach(({x,y,at},i)=>{
          // The hit rides on with a target that moves.
          const from=resolvePoint(ctx,params.from,when(at*span-shots.value[i].y),null)??[-4.4,1.4,0],to=resolvePoint(ctx,params.to,when(Math.max(t,at*span)),null)??[4.4,1.4,0]
          w.set(x,y,0).applyQuaternion(turned)
          world[i][0].fromArray(from)
          world[i][1].fromArray(to).add(w)
          toLocalVec(ctx.group,world[i][0],muzzle.value[i])
          toLocalVec(ctx.group,world[i][1],goal.value[i])
        })
        a.tick(Math.min(t,span*.9999))
        let lamps=0
        plan.forEach(({at},i)=>{
          const q=1-(at-p)*span/shots.value[i].y
          if(q<=0||q>=1)return
          v.lerpVectors(...world[i] as [import('three').Vector3,import('three').Vector3],q)
          w.lerpVectors(...world[i] as [import('three').Vector3,import('three').Vector3],Math.max(0,q-.16))
          extra.mist?.trail(w,v,.34,.55)
          if(lamps++<2)ctx.emitLight({color,position:v.toArray(),intensity:1.5+W*14,distance:7})
        })
      },
      dispose:release(ctx,a)
    }
  }
})
