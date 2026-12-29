import {FrontSide,NormalBlending} from 'three'
import {copiesOf,mark,motes,surface} from '../../../../core/formKit/parts.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {frame} from '../scene.js'

const skin=frame+`
vec3 surface(vec2 uv){
  float a=turn*uv.x,t=(uv.y-.5)*3.14159265;
  vec3 p=vec3(cos(a)*cos(t),sin(t),-sin(a)*cos(t));
  if(uLayout>.5&&uLayout<1.5){
    vec2 k=unitAt(uv.y*turn);
    p=vec3(unitAt(a)*(.69+.31*k.x),.31*k.y);
  }
  if(uLayout>1.5){
    // The central third is a straight cylinder. Both end caps are hemispheres.
    float s=uv.y*3.-1.5;
    float angle=sign(s)*max(0.,abs(s)-.5)*1.57079633;
    p=vec3(sin(angle)+.62*clamp(2.*s,-1.,1.),unitAt(a)*cos(angle));
  }
  p.x*=uSize;
  p.xz=spun(uPath*.35*uDirection)*p.xz;
  return p+vec3(0.,1.55,0.);
}
`

const frozen=frame+`
const vec3 centre=vec3(0.,1.55,0.);
const vec3 bright=vec3(.39,.89,1.),blue=vec3(.025,.43,.88);
float freeze(){
  return smoothstep(.08,.99,uT)*outAt(6.39,7.88,uT);
}
`

// A refracted ray samples two fracture planes at different depths. The
// underlying capillaries move by parallax, the etched seams stay on the shell.
const glaze=frozen+`
vec4 paint(Hit h){
  vec3 p=h.pos-centre;
  float t=uT-uHit;
  float soot=lattice(p*16.+uPattern);
  float rough=strata(p*3.+uPattern);
  float edge=freeze()-.64*rough-.16-.15*p.y;
  if(edge<0.)discard;
  vec3 micro=vec3(rough,lattice(p*8.21),soot)-.5;
  vec3 n=normalize(h.normal+micro*.14);
  vec3 sky=reflect(-h.view,n),through=refract(-h.view,n,.767);
  float cover=fresnel(h.normal,h.view,2.1);
  float length1=uLayout>.5&&uLayout<1.5?.47:1.13;
  vec3 core=p+through*(.36+.14*rough)*length1;
  vec3 skin=p+through*.09*length1+micro*.06;
  vec2 deep=plates(core*2.83+micro*.091+uPattern);
  float fault=ink(deep.y-deep.x,.027)*smoothstep(.26,.64,rough);
  vec2 cuts=plates(skin*2.06+micro*.068+uPattern);
  float line=ink(cuts.y-cuts.x,.013);
  float hair=0.,spike=0.;
  #if OCTAVES > 1
  vec2 hairs=plates(skin*6.37+micro*.27+uPattern);
  hair=ink(hairs.y-hairs.x,.006)*outAt(.0,.24,cuts.y-cuts.x);
  vec3 splinter=core*vec3(4.,1.1,5.);
  splinter.x+=core.y*.87;
  vec2 shards=plates(splinter+uPattern);
  spike=ink(shards.y-shards.x,.014)*outAt(-.75,-.26,p.y+.13*rough);
  #endif
  float stream=strata(core*vec3(3.4,6.1,3.8)+uPattern+rough);
  float fleck=smoothstep(.35,.8,stream);
  float veins=1.59*fault+.56*hair+.59*spike+line*(.39+.74*soot);
  float top=length(p-vec3(0.,1.,0.));
  float wave=bell((top-2.53*grow(t,2.13)+.18*micro.z)*8.)*outAt(.12,1.31,t)*step(0.,t);
  float impact=smoothstep(.07,.49,t)*outAt(1.7,2.94,t);
  float rim=outAt(.01,.1,edge);
  float frost=bell((sky.y-.47+micro.x*.27)*11.)+.57*bell((sky.y+.61)*7.);
  float fire=bell((top-.43)*2.1)*smoothstep(.93,1.51,uT)*outAt(6.21,6.62,uT);
  vec3 cold=mix(vec3(.002,.021,.081),blue,.12+.31*keyed(n)+fleck*.24);
  vec3 c=cold*(.46+.47*fleck)+blue*(.061+.34*fault+.39*frost+.39*cover);
  c+=blue*spike*.48+bright*(rim*.73+cover*.91+gloss(n,h.view,76.)*1.6+frost*.18);
  c+=mix(blue,bright,.64)*veins*(.41+1.64*wave+.39*impact);
  c+=uPower*(uGlow*.16+uBody*(.19+.57*veins))*fire;
  c+=uPower*(blue+.26*bright)*wave*(.63+.52*soot);
  float alpha=.56+.45*cover+.62*rim+.26*veins+.29*wave+.28*frost;
  return vec4(c,min(1.,alpha)*smoothstep(.0,.09,edge));
}
`

// Reuse an actual ricochet's launch time and normal. The normal points along
// the difference of the incoming and reflected velocities. Its negative dives
// into the ice, carrying a brief white core followed by a colder afterglow.
const intrusion=frozen+`
vec4 mote(float q){
  float age=q*uDuration-seat.w;
  if(age<0.||age>.43)return vec4(0.);
  vec3 n=normalize(trait.xyz+vec3(0.,8.,0.));
  float k=grow(age,11.);
  vec3 p=seat.xyz-n*(.027+k*(uLayout>.5&&uLayout<1.5?.13:.34));
  return vec4(p,(.047+1.76*trait.w)*(1.+2.07*k));
}
`
const flash=frozen+`
vec4 speck(vec2 f,float speed){
  float age=uT-vSeat.w,dot1=dot(f,f);
  float heat=exp(-age*18.);
  float fire=heat*exp(-dot1*12.);
  vec3 c=mix(blue,bright,.29)*(1.-heat)+uBody*heat*.91+uGlow*(2.7*fire+.27*heat);
  return vec4(c*uPower,.46*exp(-dot1*4.2-age*7.9)*outAt(.28,.42,age));
}
`

// The same coordinates describe an air pocket in all three distance fields.
const pocket=frozen+`
vec4 mote(float q){
  float a=seat.x*turn,r=sqrt(seat.y)*.88;
  vec3 p=r*vec3(unitAt(a),0.);
  if(uLayout>.5&&uLayout<1.5){
    p=vec3(unitAt(seat.z*turn)*(.69+.31*p.x),.31*p.y);
  }else{
    float z=2.*seat.z-1.;
    p.xy*=sqrt(max(0.,1.-z*z));
    p.z=z*.86;
    if(uLayout>1.5)p.x+=1.24*trait.x-.62;
  }
  p.x*=uSize;
  p.xz=spun(uPath*.35*uDirection)*p.xz;
  float size=(.009+.046*pow(trait.y,4.))*smoothstep(.14,.81,freeze()-.2*trait.z);
  return vec4(centre+p,size);
}
`
const air=frozen+`
vec4 speck(vec2 f,float speed){
  f.y*=.82+.44*vTrait.x;
  float d=length(f),rim=bell((d-.77)*6.);
  float light=bell(length(f-vec2(-.37,.39))*5.);
  float flash=bell((uT-uHit-.3*vSeat.z)*5.);
  vec3 c=vec3(.002,.041,.09)+blue*.27+bright*(rim*.81+light*2.7);
  c+=uGlow*(light+rim*.32)*flash;
  return vec4(c,outAt(.84,1.,d)*(.36+.51*rim+.43*light));
}
`

export const shore=frozen+`
float lake(vec2 dir){
  return 3.62+.63*lattice(vec3(dir*5.,uPattern))+.28*lattice(vec3(dir*14.,uPattern));
}
float openAt(){
  return smoothstep(.02,1.05,uT)*outAt(6.91,uDuration-.07,uT);
}
`
const pool=shore+`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.+uPattern,uT*.23));
  float wave=bell((r-4.9*grow(uT-uHit-.58,1.7)-.25*n)*5.);
  float heat=grow(uT-1.42,2.2)*outAt(6.41,7.37,uT);
  float caustic=strata(vec3(p*vec2(1.3,3.8)+n*2.2,uT*.7));
  float warped=bell((caustic-.48)*18.);
  vec3 color=mix(vec3(.002,.012,.021),vec3(.022,.18,.27),.72*n*n);
  color+=blue*(.07*warped+.44*bell((r-.61)*1.7))*freeze();
  color+=heat*(uBody*(.012+.23*n)*warped+wave*uGlow*.29*uPower);
  float approach=lake(unitAt(a))-r;
  float foam=bell((approach-.41+n*.21)*9.);
  color+=bright*foam*(.07+.28*n);
  return vec4(color,openAt()*.84*smoothstep(-.26,.14,approach));
}
`
const bank=shore+`
vec3 surface(vec2 q){
  vec2 dir=unitAt(q.x*turn);
  float n=lattice(vec3(dir*12.,uPattern));
  float b=abs(q.y-.5)*2.;
  float r=lake(dir)+(q.y-.51)*(.5+.41*n);
  float h=(1.-b)*(.043+.135*n);
  return vec3(r*dir.x,.025+h*openAt(),r*dir.y);
}
`
const crystal=frozen+`
vec4 paint(Hit h){
  vec2 p=h.pos.xz;
  float n=strata(vec3(p*4.8,uPattern)),b=abs(h.uv.y-.5)*2.;
  vec2 cells=plates(vec3(p*2.7+.61*n,uPattern));
  float seam=ink(cells.y-cells.x,.018);
  float glitter=gloss(h.normal,h.view,31.);
  float loss=b+.76*(n-.49)+.23*(1.-freeze());
  float cover=outAt(.34,.96,loss)*smoothstep(.27,.58,n);
  float sheen=keyed(h.normal)*.39+.08+.46*seam;
  vec3 c=blue*sheen+bright*(n*n*.57+seam*.38+glitter*.92);
  return vec4(c,cover*.92*smoothstep(.03,.38,freeze()));
}
`

export function glacialField({group,detail,uniforms,loose,recipe},strikes){
  const base={uniforms,detail},roll=dice(recipe.seed,413)
  mark(group,{...base,name:'Rippled reflection',radius:5,paint:pool})
  surface(group,{...base,name:'Ice shelf',shape:bank,paint:crystal,closed:true,transparent:true,
    columns:detail.pick(242,152,79),rows:detail.pick(10,8,4),order:2})
  motes(group,{...base,name:'Air trapped in the ice',copies:copiesOf(loose(286,45),()=>[
    [roll.next(),roll.next(),roll.next(),0],[roll.next(),roll.next(),roll.next(),0]]),
    mote:pocket,speck:air,blending:NormalBlending,stretch:0,order:3,fit:true})
  motes(group,{...base,name:'Refraction below contact',copies:strikes,mote:intrusion,speck:flash,
    stretch:0,fit:true,order:4})
  surface(group,{...base,name:'Rime over blue ice',shape:skin,paint:glaze,transparent:true,side:FrontSide,
    columns:detail.pick(100,68,35),rows:detail.pick(66,45,24),closed:true,order:5})
}
