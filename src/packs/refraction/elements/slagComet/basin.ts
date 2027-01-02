import {surface} from '../../../../core/formKit/parts.js'
import {stoneSurface,stoneTones} from '../../../../core/matter/stone.js'
import {frame} from '../matter.js'

// The falling mass displaces a shallow lake of iron. The far bank piles up
// downrange and splits into slabs. Their feet stay buried as the lake cools.
const basin=frame+`
uniform vec2 uImpact;
vec3 surface(vec2 v){
  float t=uT-uHit;
  if(t<=0.)return vec3(0.,-.13,0.);
  float a=v.x*TAU,x=v.y;
  vec2 dir=polar(a);
  float down=dot(dir,uImpact);
  float bank=lattice(vec3(dir*3.1,uPattern));
  float seam=a*(9.+uCount*2.)/TAU+.36*bank;
  float slab=cellular(vec3(mod(floor(seam),9.+uCount*2.),uPattern,3.7));
  float edge=smoothstep(.02,.23,min(fract(seam),1.-fract(seam)));
  float strike=.14*down+.14*(bank-.5);
  float rim=.59+.05*(slab-.5);
  float warp=lattice(vec3(dir*6.79,uPattern+21.));
  float reach=4.26+1.18*(bank-.5)+.72*(warp-.5)+.33*down;
  float radius=x*(reach*uSize)*(1.+strike*.51);
  float delay=.083*x+.042*slab*smoothstep(.24,.56,x);
  float kick=rush(t-delay,24.);
  float height=(.31+1.09*slab*slab+.49*bank+.38*down)*(.44+.56*edge);
  float blade=pow(sat((x-.407)/(rim-.407)),1.54)*(1.-smoothstep(rim,.94,x));
  float tooth=peak((x-rim)*19.)*.31*(slab+.39)*edge;
  float up=blade*height+tooth;
  float bounce=1.+.22*peak((t-delay-.13)*13.);
  float leave=smoothstep(uDuration-.86,uDuration-.075,uT+.24*(bank-.5)+.12*x);
  float weight=kick*(1.-leave);
  float ring=sin(9.2*radius-9.*t)*exp(-t*1.72)*.045;
  float ridge=1.-smoothstep(.4,.51,x);
  float floor1=.105+ring*ridge+.15*peak((x-.406)*18.);
  vec2 bankPoint=dir*(radius+.38*up*weight)+uImpact*.43*x*weight;
  float y=mix(-.11,floor1+up*bounce-.47*smoothstep(.73,.97,x),weight);
  return vec3(bankPoint.x,y,bankPoint.y);
}
`

// A cool metallic skin grows from the edges. Convection bends the cracks,
// then slows to a stop. A last few exposed seams light the inward faces.
const foundry=frame+stoneSurface+`
vec4 paint(Hit h){
  if(h.pos.y<0.)discard;
  float x=h.uv.y,t=max(0.,uT-uHit);
  vec2 p=h.pos.xz/uSize;
  float r=length(p);
  float warmth=exp(-.51*t);
  float slow=rush(t,.75);
  vec2 drift=spun(uDirection*slow*(.82-.29*r))*p;
  vec4 a=grit(vec3(drift*1.42,uPattern+.84*slow));
  vec4 b=grit(vec3(drift*4.54+1.32*a.zw,uPattern+.94));
  vec3 n=normalize(cross(dFdx(h.pos),dFdy(h.pos))+1e-8);
  n*=n.y<-.31?-1.:1.;
  float wall=1.-smoothstep(.46,.79,x);
  float lake=1.-smoothstep(.398,.493,x+.076*(b.z-.5));
  vec3 lamp=vec3(0.,.39,0.)-h.pos;
  vec3 rock=stoneLight(h.pos*.93+.17*a.yzw,uPattern,h.pos,n,.59,wall*warmth,lamp,
    (2.31*warmth+.18)*wall,uDeep,uBody,uGlow);
  float tide=peak((x-.438+.047*(b.z-.5))*36.);
  rock+=uBody*warmth*wall*(.56*peak((x-.49)*20.)+.45*tide)*uPower;
  if(lake<.002)return vec4(rock,1.);
  vec2 cells=broken2(drift*1.58+.76*a.xy+.25*(b.yw-.5)+uPattern);
  float fissure=exp(-13.*cells.x);
  float skin=smoothstep(.38,.63,.36*a.z+.34*b.x+cells.y*.22+.068*t+.36*x-.17);
  float flow=sin(14.*r+5.23*a.y+4.*b.x-slow*17.);
  float exposed=(1.-skin)*(.8+.24*flow)+fissure*(.41+.34*b.z)+.42*tide;
  float heat=exposed*(.72+.75*warmth)*(1.-smoothstep(5.58,6.53,uT));
  vec3 metal=vec3(.039,.024,.021)*(.39+.97*b.w)+uDeep*warmth*.36;
  vec3 fire=uDeep*heat*1.7+uBody*heat*heat+uGlow*smoothstep(.95,1.58,heat);
  return vec4(mix(rock,metal+fire*uPower,lake),1.);
}
`

export function ironBasin({group,detail,uniforms},axis){
  const reach=Math.max(.001,Math.hypot(axis.x,axis.z))
  return surface(group,{name:'Exposed iron and fractured banks',detail,
    uniforms:{...uniforms,...stoneTones('fire'),uImpact:{value:[-axis.x/reach,-axis.z/reach]}},
    columns:detail.pick(180,108,58),rows:detail.pick(36,23,14),closed:true,flat:true,shape:basin,paint:foundry})
}
