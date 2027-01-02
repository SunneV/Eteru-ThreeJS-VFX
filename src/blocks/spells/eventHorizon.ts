import type {BlockFrame} from '../../core/frameTypes.js'
import {Color,Vector3} from 'three'
import {defineBlock} from '../../core/blocks.js'
import {DEG,blockMeta,smoothstep} from '../shared.js'
import {SOFT,surface} from '../../core/formKit/index.js'
import {formAccent} from '../formAccent.js'
import {release} from './places.js'

const WIDE=4.6
const spots='vec3 spot(float k,float t){return k<.5?vec3(0.):vec3(cos(k*2.1),.34*sin(k*3.7),sin(k*2.1))*hole.x*4.;}\n'
const card=`
vec3 surface(vec2 u){
  vec3 toEye=normalize(eyePoint()),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  vec2 f=(u-.5)*2.*hole.x*${WIDE.toFixed(1)};
  return right*f.x+up*f.y+toEye*hole.x*.2;
}
`
// hole: radius of the shadow, how much of the disc burns, roll of the disc in
// the picture, how flat it is seen. Light that passes the shadow bends round
// it, so the far side of the disc stands over it as an arch.
const paint=`uniform float life,second,pattern;
uniform vec4 hole;
uniform vec3 deep,body,glow;
// The matter of the disc at a distance d from the middle: streaks that shear.
float matter(vec2 dir,float d,float T){
  float a=T*(1.9/pow(max(d,.8),.7)),c=cos(a),s=sin(a);
  vec2 q=vec2(dir.x*c-dir.y*s,dir.x*s+dir.y*c);
  float broad=strata(vec3(q*1.7,d*1.6+pattern)),fine=lattice(vec3(q*3.1,d*7.5-T*.4+pattern)+broad),thread=pow(1.-abs(2.*fine-1.),3.);
  return .30+.75*broad*broad+.95*thread*broad;
}
vec3 burn(float h){return mix(mix(deep,body,smoothstep(.05,.55,h)),mix(glow,vec3(1.),.35),smoothstep(.6,1.5,h))*(.35+1.05*h);}
vec4 paint(Hit h){
  vec2 p=(h.uv-.5)*2.*${WIDE.toFixed(1)};
  p=spun(hole.z)*p;
  float r=length(p),T=life*second;
  if(r>${WIDE.toFixed(1)}||hole.x<=.001)discard;
  vec2 dir=p/max(r,1e-4);
  // The near half of the disc crosses in front of the shadow.
  vec2 q=vec2(p.x,p.y/hole.w);
  float d=length(q),soft=max(fwidth(d),.02),near=smoothstep(.02,-.02,p.y);
  float straight=smoothstep(1.62-soft,1.80,d)*smoothstep(4.1,2.3,d)*pow(1.9/max(d,1.),1.5);
  float shadow=smoothstep(1.02,.985,r);
  straight*=mix(1.-shadow,1.,near);
  float lightOf=straight*matter(q/max(d,1e-4),d,T);
  // The far half, lifted over the shadow, and its thin twin below.
  float up=smoothstep(-.35,.75,dir.y),arch=1.70+(r-1.06)*(1.25+1.4*(1.-up)),ring=smoothstep(1.02,1.10,r)*exp(-max(0.,r-1.12)*mix(6.5,2.1,up))*(.20+.95*up);
  lightOf+=ring*matter(vec2(dir.x,-dir.y),arch,T)*(1.-near*straight);
  // What turns towards the eye burns brighter.
  float turning=1.+.62*clamp(-p.x/max(1.,d),-1.,1.);
  lightOf*=turning*hole.y;
  float last=exp(-abs(r-1.045)/.022)*1.25*hole.y*(.75+.25*turning);
  // Dust far out is dragged in.
  float arm=atan(dir.y,dir.x),wind=strata(vec3(vec2(cos(arm+3.1/max(r,.6)+T*.5),sin(arm+3.1/max(r,.6)+T*.5))*1.9,r*.8+pattern));
  float dust=smoothstep(.52,.80,wind)*smoothstep(1.05,1.7,r)*smoothstep(${WIDE.toFixed(1)},2.0,r)*.30*hole.y;
  vec3 col=burn(lightOf)*min(1.,lightOf*2.)+mix(glow,vec3(1.),.5)*last+mix(deep,body,.55)*dust;
  float cover=max(shadow,min(1.,max(lightOf,max(last,dust))));
  // Its pull darkens the air around the shadow.
  float dim=.62*smoothstep(3.4,1.,r)*min(1.,hole.y*2.);
  float all=max(cover,dim);
  if(all<.004)discard;
  return vec4(col/all,all);
}
`
// 59. blk-event-horizon
// A hole in the air: black in its middle, a burning disc round it whose far
// side bends over the shadow, dust and light that fall in.
defineBlock({
  ...blockMeta('blk-event-horizon'),
  build(ctx,params){
    const span=ctx.duration,R=params.radius,hole={value:[0,0,params.roll*DEG,Math.max(.06,Math.sin(params.tilt*DEG))]}
    const a=formAccent(ctx,ctx.group,{spots:'uniform vec4 hole;\n'+spots,style:SOFT,colors:{hole}})
    surface(ctx.group,{name:'Hole',columns:1,rows:1,uniforms:a.uniforms,detail:a.detail,order:4,transparent:true,shape:'uniform vec4 hole;\n'+card,paint})
    const beats=[.04,.14,.26,.38,.50,.62,.74]
    a.ribbons({name:'Light that falls in',spot:0,at:beats.map(b=>b+.16),span:.30,count:34,wide:R*.085,way:'inward',coil:[R*5.2,1.3,.55,0],spread:.05})
    a.sparks(beats.map(b=>({mode:'gather',spot:0,at:b+.12,count:48,span:.75})),{pullOf:[R*6.4,.9,.75,0],grain:[.008,.012+R*.02],stretch:9})
    a.lights([{kind:'flash',spot:0,at:.02,span:.4,radius:R*2.4,power:.8},{kind:'flash',spot:0,at:.93,span:.5,radius:R*3.6,power:1.2},{kind:'ring',spot:0,at:.93,span:.7,radius:R*5,power:.9}])
    const color=new Color(ctx.palette[1]).lerp(new Color(ctx.palette[2]),.4).getHex(),at=new Vector3(),out=new Vector3()
    return {
      update(t,extra:BlockFrame={}){
        const p=t/span,born=smoothstep(0,.20,p),gone=1-smoothstep(.86,.94,p),beat=1+.035*Math.sin(t*9)*born
        hole.value[0]=Math.max(.001,R*born**.7*gone*beat)
        hole.value[1]=born*gone*params.intensity*(1+1.4*smoothstep(.76,.90,p))
        a.tick(Math.min(t,span*.9999))
        ctx.group.getWorldPosition(at)
        const power=hole.value[1]
        if(power<.02)return
        ctx.emitLight({color,position:at.toArray(),intensity:(3+R*5)*power,distance:9+R*7})
        for(let i=0;i<3;i++){
          const turn=t*2.6+i*2.094
          extra.mist?.trail(at.clone().add(out.set(Math.cos(turn)*R*3.4,-.2,Math.sin(turn)*R*3.4)),at,R*.9,.5*power)
        }
      },
      dispose:release(ctx,a)
    }
  }
})
