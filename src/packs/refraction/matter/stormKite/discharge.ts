import {AdditiveBlending} from 'three'
import {copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {frame} from '../scene.js'
import {joint} from './armour.js'

// A small steel fleck inherits its own plate's position and recoil velocity
// at release. The second flight begins when the vanes spring shut.
const fleck=joint+`
vec4 mote(float q){
  float t=seat.w,age=q*uDuration-t;
  if(age<0.||age>1.91)return vec4(0.);
  vec3 p=jointAt(seat.xyz,t),prior=jointAt(seat.xyz,t-.023);
  vec3 dir=normalize(vec3(seat.xy,.5)+.46*(trait.xyz-.5));
  vec3 v=dir*(.73+trait.y*2.9)+(p-prior)*6.7;
  v.y+=.21+1.68*trait.z;
  float ground=max(.0,p.y-.036);
  float landing=(v.y+sqrt(v.y*v.y+19.6*ground))/9.8;
  float air=min(age,landing),rest=age-air;
  p.xz+=v.xz*(grow(air,2.1)*.48+.071*grow(rest,7.));
  p.y+=air*(v.y-4.9*air);
  p.y+=max(0.,rest*(.21*(9.8*landing-v.y)-4.9*rest));
  float hot=outAt(.0,1.15+.51*trait.x,age)*outAt(.05,.46,rest);
  float size=(.006+.026*trait.w*trait.w)*hot;
  #if OCTAVES < 4
  size*=OCTAVES==1?1.95:1.27;
  #endif
  return vec4(p,size);
}
`
const filings=frame+`
vec4 speck(vec2 f,float speed){
  float age=uT-vSeat.w,d=length(f);
  float core=bell(d*3.),roll=.69+.31*sin(age*34.+vTrait.x*29.);
  vec3 c=mix(uBody,uGlow,.14+.72*core);
  c=mix(c,vec3(1.,.51,.13),.52*step(vSeat.w,5.3)*vTrait.z);
  return vec4(c*(.41+1.36*core)*uPower,outAt(.03,1.,d)*roll);
}
`

// The arc sweeps across the curved face. Peaks match the number of vanes;
// the wave's broken filaments run ahead of the slower mechanical recoil.
const halo=joint+`
vec3 surface(vec2 q){
  float age=uT-seat.x;
  if(age<0.||age>1.48)return vec3(0.);
  float a=q.x*turn,v=q.y;
  vec2 dir=unitAt(a);
  float progress=grow(age,4.14);
  float spike=pow(.5+.5*cos(uCount*a+uPattern),8.);
  float kink=lattice(vec3(dir*12.,uPattern+uT*6.2));
  float r=progress*seat.y*(.69+.29*v+.13*spike+.092*(kink-.5));
  vec3 p=jointAt(vec3(0.,0.,.39));
  // Match the broad shoulders and tucked point of the shield. Keep
  // the lower arc above ground as it clears the lowest plate.
  float tuck=max(0.,-dir.y);
  p.xy+=r*dir*vec2(.95+.22*dir.y,.84-.14*tuck);
  p.z+=.11+progress*seat.z*(.28+v*.54)+kink*.17;
  return p;
}
`
const corona=frame+`
vec4 paint(Hit h){
  if(h.pos.y<.024)discard;
  float age=uT-h.seat.x,v=h.uv.y;
  vec2 dir=unitAt(h.uv.x*turn);
  float n=strata(vec3(dir*9.+uPattern,v-age*3.1));
  float thread=bell((v-.81+.19*(n-.5))*31.);
  thread+=.43*bell((v-.41+.39*(n-.5))*16.);
  float veil=smoothstep(.35,.76,n)*bell((v-.71)*5.);
  float fade=grow(age,31.)*outAt(.09,1.16,age);
  float sparks=lattice(vec3(dir*43.,uT*13.+uPattern));
  vec3 cold=mix(uBody,uGlow,.22+thread*.55);
  vec3 c=mix(cold,vec3(1.,.39,.073),h.seat.w*.51);
  float cut=outAt(.93,1.,v)*smoothstep(.07,.31,v)*smoothstep(.03,.24,h.pos.y);
  return vec4(c*uPower,fade*cut*(thread+veil*.72)*(.17+.86*sparks));
}
`

export function discharge({group,recipe,uniforms,loose,detail,hit},centres){
  const base={uniforms,detail},r=dice(recipe.seed,114)
  const filingsCount=loose(2470,369)
  const shavings=motes(group,{...base,name:'Sparks shaken off the vanes',mote:fleck,speck:filings,
    stretch:2.73,fit:true,copies:copiesOf(filingsCount,i=>{
      const pin=centres[i%centres.length],radius=Math.hypot(pin[0],pin[1])
      const t=r.next()<.39?hit+.071*radius:5.35+.049*radius
      return [[...pin,t+r.range(.015,.16)],[r.next(),r.next(),r.next(),r.next()]]
    })})
  const peaks=[[hit+.04,2.29,.49,1],[5.35,2.77,.87,0],[5.45,2.11,-.81,0]]
  const ring=surface(group,{...base,name:'Return pulse',flat:true,transparent:true,blending:AdditiveBlending,
    copies:copiesOf(peaks.length,i=>[peaks[i],[0,0,0,0]]),shape:halo,paint:corona,
    columns:detail.pick(250,142,69),rows:detail.pick(24,16,7),order:5,closed:true})
  return {filings:shavings,ring}
}
