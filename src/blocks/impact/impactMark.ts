import type {RenderNode} from '../../core/renderNode.js'
import {defineBlock} from '../../core/blocks.js'
import {blockMeta} from '../shared.js'
import {mark} from '../../core/formKit/index.js'
import {floorFrame,formAccent} from '../formAccent.js'

const paint=`
uniform float life,second,reach,depth,matter,pattern;
uniform vec3 deep,body,glow;
float jagged(float x,float id){float i=floor(x),f=x-i;return mix(cellular(vec3(i,id,3.3)),cellular(vec3(i+1.,id,3.3)),f)-.5;}
// Cracks that run out from the hit and split. Gives the distance to the
// nearest one and how far along it this place lies.
vec2 cracks(vec2 p,float r,float a){
  vec2 best=vec2(9.,1.);
  for(int i=0;i<11;i++){
    float n=float(i)+pattern,to=6.2832*(float(i)+.7*cellular(vec3(n,1.,2.)))/11.,far=reach*(.40+.6*cellular(vec3(n,5.,2.)));
    float turn=mod(a-to+3.1416,6.2832)-3.1416,bend=.34*jagged(r*1.5,n)+.12*jagged(r*5.1,n+7.);
    float off=turn*r-bend*min(1.,r);
    float fork=reach*(.22+.3*cellular(vec3(n,8.,4.))),side=cellular(vec3(n,3.,9.))>.5?1.:-1.;
    float split=off-side*(r-fork)*(.45+.4*jagged(r*2.3,n+3.));
    float width=1.-r/far;
    if(width>0.&&abs(turn)<1.5){
      if(abs(off)<best.x)best=vec2(abs(off),width);
      if(r>fork&&abs(split)<best.x)best=vec2(abs(split),width*.7);
    }
  }
  return best;
}
vec4 mark(vec2 p,float r,float a){
  if(r>reach)discard;
  float s=life*second,grown=reach*(1.-exp(-s*13.));
  float broad=strata(vec3(p*.62,pattern)),grain=strata(vec3(p*3.1,pattern+5.)),dust=lattice(vec3(p*17.,pattern));
  vec2 c=cracks(p+.22*(vec2(broad,grain)-.5),r,a);
  float shown=smoothstep(grown,grown*.86,r),pen=max(fwidth(c.x),.003);
  float volt=step(1.5,matter)*step(matter,2.5),frost=step(.5,matter)*step(matter,1.5);
  float wide=(.012+.055*c.y*c.y)*depth*(1.-.55*volt),line=smoothstep(wide+pen,wide-pen*.5,c.x)*shown;
  float near=exp(-c.x*mix(9.,14.,volt))*c.y*shown;
  // Heat leaves the thin ends first and lingers where the floor was hit.
  float age=s*mix(.42,.95,volt),cool=exp(-age*(1.6-.95*c.y)),beat=.82+.18*sin(s*5.+broad*19.);
  float heat=line*cool*(.45+.8*c.y)*beat+near*.42*cool*(.5+.8*grain);
  float ember=smoothstep(.80,.93,dust)*smoothstep(reach*.62,0.,r)*exp(-s*.34)*(.5+.5*sin(s*3.1+dust*90.));
  heat+=ember*.75*(1.-frost);
  float scar=smoothstep(.98,.12,r/reach+.85*(broad-.5)+.35*(grain-.5))*shown;
  float veil=scar*depth*(.34+.4*grain)*(1.-.75*frost),cut=line*(.86-.25*frost);
  vec3 base=mix(vec3(.004,.005,.008),mix(body,glow,.45)*.34,frost*.7);
  // Rime grows between the cracks and catches the light.
  float rime=frost*scar*smoothstep(.42,.75,grain)*(.35+.65*pow(dust,3.))*min(1.,s*1.4)*exp(-s*.05);
  vec3 hot=mix(mix(deep,body,smoothstep(.02,.35,heat)),glow,smoothstep(.45,1.05,heat))*(.8+1.5*heat);
  float lit=clamp(heat*1.5,0.,1.);
  vec3 col=mix(base,mix(body,glow,.7)*.75,rime);
  float cover=max(max(veil,cut),rime*.7);
  float edge=smoothstep(1.,.86,r/reach);
  return vec4(mix(col,hot,lit),max(cover,lit)*edge);
}
`
const matters={fire:0,light:0,stone:0,frost:1,volt:2,wind:0}

// 48. blk-impact-mark
// What a hit leaves on the floor: cracks that run out and split, glow and cool
// down from their thin ends, soot or rime around them.
defineBlock({
  ...blockMeta('blk-impact-mark'),
  build(ctx,params){
    const {frame,update}=floorFrame(ctx,params.ground),R=params.radius
    const a=formAccent(ctx,frame,{spots:[[0,0,0]]})
    mark(frame,{name:'Impact mark',radius:R,detail:a.detail,order:1,y:params.lift,paint,
      uniforms:{...a.uniforms,reach:{value:R},depth:{value:params.depth},matter:{value:matters[params.matter]??0}}})
    return {
      update(t){
        update()
        a.tick(Math.min(t,ctx.duration*.9999))
      },
      dispose(){
        a.tick.dispose()
        frame.traverse((o:RenderNode)=>{o.geometry?.dispose();o.material?.dispose()})
        frame.removeFromParent()
      }
    }
  }
})
