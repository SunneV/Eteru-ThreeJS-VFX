import type {BlockFrame} from '../../core/frameTypes.js'
import {AdditiveBlending,Color,Vector3} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {DEG,blockMeta,smoothstep} from '../shared.js'
import {FROST,SOFT,surface} from '../../core/formKit/index.js'
import {formAccent} from '../formAccent.js'
import {release} from './places.js'

// gale: radius of the mouth, depth, how far it stands from the middle, turns
// a second. `up` says how much of it is there.
const place=`
uniform vec4 gale;uniform float up,side;
uniform float high;
vec3 throatOf(){return axis*side*gale.z+vec3(0.,high,0.);}
vec3 spot(float k,float t){
  vec3 x,z;square(axis,x,z);
  if(k<.5)return throatOf();
  float a=k*2.39996+side*gale.w*6.2832*t*cycle;
  return throatOf()+axis*side*gale.y+(x*cos(a)+z*sin(a))*gale.x;
}
`
const wound=`
vec3 wayOf(float v){
  vec3 x,z;square(axis,x,z);
  float s=clamp(fract(trait.y+life*cycle*(.42+.30*trait.z))-v*(.16+.14*trait.w),0.,1.),r=gale.x*(.07+.93*pow(s,1.35))*seat.y*(.92+.16*trait.w)*(.35+.65*up);
  float a=trait.x*6.2832+side*gale.w*6.2832*life*cycle*(1.35-.55*s)-side*v*(2.7-1.1*s);
  return throatOf()+axis*side*s*gale.y*(.5+.5*up)+(x*cos(a)+z*sin(a))*r+wander(s*2.6+trait.w*9.-life*cycle*.8,seat.w*5.)*wild*.22*s*gale.x*.4;
}
float powerOf(vec4 seat,vec4 trait,float v){
  float s=fract(trait.y+life*cycle*(.42+.30*trait.z));
  return up*smoothstep(0.,.10,s)*smoothstep(1.,.80,s)*pow(1.-v,1.1)*smoothstep(0.,.07,v)*seat.z;
}
`
// The air itself: a torn sheath between the strands.
const sheath=`
vec3 surface(vec2 u){
  vec3 x,z;square(axis,x,z);
  float s=u.y,a=u.x*6.2832,r=gale.x*(.06+.90*pow(s,1.35))*(.35+.65*up);
  r*=1.+.10*sin(a*3.-side*life*cycle*9.+s*7.)*s;
  return throatOf()+axis*side*s*gale.y*(.5+.5*up)+(x*cos(a)+z*sin(a))*r;
}
`
const sheathPaint=`uniform float life;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float s=h.uv.y,a=h.uv.x*6.2832+side*(s*4.6+gale.w*6.2832*life*cycle*(1.25-.5*s)),run=life*cycle;
  vec3 q=vec3(cos(a),sin(a),0.);
  float broad=strata(q*1.7+vec3(0.,0.,s*2.2-run*.9)),fine=strata(vec3(q.xy*5.2,s*3.4-run*1.8)+broad),thread=pow(1.-abs(2.*fine-1.),5.);
  float facing=abs(dot(h.normal,h.view)),rim=pow(1.-facing,2.2),torn=smoothstep(.40,.72,broad*.6+fine*.5);
  float light=(torn*(.20+.55*rim)+.75*thread*(.35+rim))*smoothstep(0.,.10,s)*smoothstep(1.,.70,s+.28*(broad-.5))*up;
  if(light<.005)discard;
  float heat=clamp(.25+.8*thread+.4*(1.-s),0.,1.);
  return vec4(mix(mix(deep,body,smoothstep(0.,.45,heat)),glow,smoothstep(.55,1.,heat))*(.7+.6*heat),min(1.,light));
}
`
// 57. blk-twin-gale
// Two funnels that turn against each other. Each is wound out of strands of
// air that run from its throat to its mouth and drag splinters along.
defineBlock({
  ...blockMeta('blk-twin-gale'),
  build(ctx,params){
    const span=ctx.duration,R=params.radius,yaw=params.yaw*DEG,axis=[Math.sin(yaw),0,Math.cos(yaw)],up={value:0},all=[]
    for(const [side,color,style] of [[1,params.leftColor,FROST],[-1,params.rightColor,SOFT]]){
      const base=new Color(color),a=formAccent(ctx,ctx.group,{spots:place,style,axis,salt:side+3,
        palette:[base.clone().multiplyScalar(.16),base,base.clone().lerp(new Color('#ffffff'),.78)].map(c=>'#'+c.getHexString()),
        colors:{gale:{value:[R,params.depth,params.gap,params.spin]},up,side:{value:side},high:{value:params.height}}})
      surface(ctx.group,{name:'Sheath of air',columns:a.detail.pick(48,32,20),rows:a.detail.pick(20,12,8),closed:true,uniforms:a.uniforms,detail:a.detail,order:3,transparent:true,blending:AdditiveBlending,
        shape:'uniform float life;\n'+a.at+sheath,paint:a.at+sheathPaint})
      const layer=(name,count,wide,off,power,wire)=>a.ribbons({name,count,wide,wire,rows:[46,28,16],way:wound,fill:(i,n)=>[[0,off,power,i+1],[(i+a.roll.next()*.8)/n,a.roll.next(),a.roll.next(),a.roll.next()]]})
      layer('Strands of air',30,R*.17,1,.8,.55)
      layer('Heart of the gale',12,R*.10,.42,1,1)
      layer('Torn threads',16,R*.035,1.16,1,1)
      a.sparks([...[1,2,3,4].map(spot=>({mode:'shed',spot,at:[.06,.9],count:22,span:.8})),{mode:'gather',spot:0,at:.22,count:40,span:.5},{mode:'gather',spot:0,at:.5,count:40,span:.5}],
        {shedOf:[R*1.6,.3,1.4,.3],pullOf:[R*2.6,.5,.9,0],grain:[.009,.03],stretch:7})
      a.lights([{kind:'flash',spot:0,at:.02,span:.4,radius:R*.9,power:.6}])
      all.push([a,base.getHex(),side])
    }
    const at=new Vector3(),dir=new Vector3().fromArray(axis),from=new Vector3()
    return {
      update(t,extra:BlockFrame={}){
        const p=t/span
        up.value=smoothstep(0,.16,p)*(1-smoothstep(.84,1,p))*params.intensity
        for(const [a,color,side] of all){
          a.tick(Math.min(t,span*.9999))
          if(up.value<.03)continue
          ctx.group.getWorldPosition(at).addScaledVector(dir,side*(params.gap+params.depth*.6)).setY(at.y+params.height)
          ctx.emitLight({color,position:at.toArray(),intensity:(2+R*2.2)*up.value,distance:6+R*5})
          extra.mist?.trail(from.copy(at).addScaledVector(dir,-side*params.depth*.5),at,R*.8,.7*up.value)
        }
      },
      dispose:release(ctx,...all.map(x=>x[0]))
    }
  }
})
