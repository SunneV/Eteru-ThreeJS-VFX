import {AdditiveBlending,Vector4} from 'three'
import {copiesOf,motes} from '../../../core/formKit/index.js'

// What a blow throws about: for a tenth of a second a star of light whose long
// rays lie across the way of both, and then sparks of both kinds in a fan that
// fall, trail and go out. Four blows can be in the air at once.
const SLOTS=4
const spark=`
uniform float uT;
uniform vec4 uHit[${SLOTS}],uDir[${SLOTS}];
varying vec3 vLit;
varying vec2 vLies;
vec4 mote(float x){
  int k=int(seat.w);
  vec4 hit=uHit[k],dir=uDir[k];
  // The way it goes is looked up three hundredths of a second ahead.
  bool star=seat.z>1.5;
  float t=uT+(star?0.:(x-life)*5.)-hit.w-(star?0.:.05*trait.x),size=length(dir.xyz);
  vLit=vec3(0.);vLies=vec2(1.,0.);
  if(t<0.||size<.01)return vec4(0.);
  vec3 z=dir.xyz/size,a=normalize(cross(z,vec3(.13,1.,.2))),b=cross(z,a);
  if(star){
    // The star. dir.w: how strong.
    if(t>.32)return vec4(0.);
    vec4 at1=viewMatrix*vec4(z,0.);vec2 flat1=at1.xy;vLies=length(flat1)>.05?normalize(flat1):vec2(1.,0.);
    vLit=vec3(exp(-t*13.)*dir.w,seat.z,0.);
    return vec4(hit.xyz,size*(1.5+3.*t)*(seat.z>2.5?.9:2.6));
  }
  float s=trait.w*6.2832,lasts=.55+1.1*trait.y*trait.y;
  if(t>lasts)return vec4(0.);
  // Most fly out in the disc between both, some along with each.
  vec3 way=normalize((a*cos(s)+b*sin(s))*(.35+.65*sqrt(trait.x))+z*seat.x*(.12+.95*trait.z*trait.z));
  float quick=size*(2.6+5.2*trait.x*trait.y),drag=2.2;
  vec3 p=hit.xyz+z*seat.x*size*.10+way*quick*(1.-exp(-drag*t))/drag-vec3(0.,4.9*t*t*(.35+.5*trait.z),0.);
  if(p.y<.02)return vec4(0.);
  float left=1.-t/lasts;
  vLit=vec3(left*left*(.55+.9*trait.y)*(.75+.25*sin(uT*60.+seat.y*40.))*dir.w,0.,seat.x);
  return vec4(p,(.075+.17*trait.z*trait.z)*(.5+.07*size));
}
`
const speck=`
uniform vec3 body,glow,body2,glow2;
varying vec3 vLit;
varying vec2 vLies;
vec4 speck(vec2 q,float speed){
  if(vLit.x<=.003)discard;
  if(vLit.y>1.5){
    // Long rays along the disc, short ones across, and a round heart.
    vec2 p=vec2(dot(q,vec2(-vLies.y,vLies.x)),dot(q,vLies));float r=length(q);
    if(r>1.)discard;
    float ray=exp(-abs(p.y)*(vLit.y>2.5?5.:46.))*pow(max(0.,1.-abs(p.x)),2.)+.55*exp(-abs(p.x)*60.)*pow(max(0.,1.-abs(p.y)*1.5),2.)+(vLit.y>2.5?.9:.18)*pow(max(0.,1.-r),3.);
    vec3 c=mix(mix(body,glow,.7),mix(body2,glow2,.7),smoothstep(-.35,.35,dot(q,-vLies)));
    return vec4(mix(c,vec3(1.),.55)*ray*vLit.x*1.7,min(1.,ray*vLit.x));
  }
  float r=length(q);if(r>1.)discard;
  vec3 a=vLit.z>0.?mix(body2,glow2,.6):mix(body,glow,.6);
  float core=smoothstep(.55,0.,r),halo=pow(max(0.,1.-r),2.);
  return vec4((a*halo+mix(a,vec3(1.),.5)*core*2.)*vLit.x,min(1.,(core+halo)*vLit.x));
}
`
// hits like those of `bursts`, power: how bright its star is.
export function sparks(group,{roll,uniforms,detail,hits}){
  const hit={value:Array.from({length:SLOTS},()=>new Vector4())},dir={value:Array.from({length:SLOTS},()=>new Vector4())}
  motes(group,{name:'Sparks and stars of the blows',uniforms:{...uniforms,uHit:hit,uDir:dir},detail,mote:spark,speck,stretch:7,order:6.6,blending:AdditiveBlending,
    copies:copiesOf(SLOTS*(2+detail.copies(190,30)),i=>{const k=i%SLOTS,n=Math.floor(i/SLOTS);return [[n<2?0:i%8<4?-1:1,roll.next(),n<2?2+n:0,k],[roll.next(),roll.next(),roll.next(),roll.next()]]})})
  return T=>{
    for(let k=0;k<SLOTS;k++){
      const h=hits.findLast((h,i)=>i%SLOTS===k&&T>=h.t-.02),d=dir.value[k]
      if(!h||T>h.t+1.8){d.set(0,0,0,0);continue}
      hit.value[k].set(h.at.x,h.at.y,h.at.z,h.t);d.set(h.way.x*h.size,h.way.y*h.size,h.way.z*h.size,h.power??1)
    }
  }
}
