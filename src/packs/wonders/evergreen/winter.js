import {copiesOf,motes} from '../../../core/formKit/index.js'
import {gl,TONES} from '../kit.js'
import {inkSpots,lettering} from './greeting.js'
import {CROWN,tree,WHEN} from './tree.js'

// Flakes. trait.w: 0 snow of the night, 1 golden snow the star throws over the
// ground, 2 gold that rains out of the star, 3 what the tree turns into, 4
// snow that is thrown or shaken off, 5 sparks of the letters, 6 petals of fire
// that fly out of the star and set a stroke alight.
const flake=tree+lettering+gl`
vec4 mote(float l){
  float t=l*cycle,own=trait.x,k=trait.w,star=t-${WHEN.star};
  if(k<.5){
    float speed=.42+.38*trait.y,fall=fract(seat.y-live(t)*speed/7.4),y=fall*7.4,in1=smoothstep(.0,1.6,t-seat.w)*(1.-smoothstep(${WHEN.ash+.6},${WHEN.ash+1.55},t));
    vec2 w=windOf(t-.3*own)*(.55+.4*trait.z);
    vec3 p=vec3(seat.x,y,seat.z)+vec3(w.x,0.,w.y)*(1.2-.5*fall)+vec3(sin(live(t)*(.9+own)+own*40.),0.,cos(live(t)*(.8+trait.y)+own*31.))*.16*wild;
    // The front of the burst pushes them outwards.
    vec3 off=p-vec3(0.,3.2,0.);float d=length(off),hit=star-d*.09;
    if(hit>0.)p+=off/d*1.1*(1.-exp(-3.*hit))*exp(-.55*hit);
    float more=trait.z<.45?1.:smoothstep(0.,1.2,star);
    return vec4(p*size,(.012+.024*pow(trait.z,2.))*in1*more*smoothstep(0.,.05,fall)*smoothstep(1.,.93,fall));
  }
  if(k<1.5){
    float s=star-.05-.10*own;
    if(s<0.)return vec4(0.);
    float reach=(1.6+4.8*sqrt(seat.y))*(1.-exp(-(1.5+.5*trait.y)*s)),up=(.35+1.5*trait.z*trait.z)*4.*(1.-exp(-2.2*s))*exp(-.95*s),life1=1.-smoothstep(2.0+1.2*trait.y,3.2+1.2*trait.y,s);
    float a=seat.x*6.28318+turn*.55*(1.-exp(-1.2*s));
    vec2 w=windOf(t)*.18*s*trait.z;
    if(seat.w>1.)return vec4(0.);
    return vec4(vec3(cos(a)*reach+w.x,.06+up*.62,sin(a)*reach+w.y)*size,(.011+.026*pow(seat.w,3.))*life1*smoothstep(0.,.08,s));
  }
  if(k<2.5){
    float s=star-1.9*trait.y*trait.y,b=s/(1.7+1.1*own);
    if(s<0.||b>1.)return vec4(0.);
    float a=seat.x*6.28318,out1=(.45+2.6*seat.y)*(1.-exp(-1.7*s));
    vec3 p=vec3(cos(a)*out1,${CROWN}+(.9*trait.z+.25)*(1.-exp(-3.*s))-.62*s*s/(1.+.30*s),sin(a)*out1)+vec3(sin(s*3.+own*20.),0.,cos(s*2.6+own*30.))*.10*s;
    p.y=max(.05,p.y);
    return vec4(p*size,(.010+.020*pow(seat.w,2.))*(1.-b)*smoothstep(0.,.05,b));
  }
  if(k>4.5){
    vec3 eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz/size,to=letterAt(seat.xy,seat.z,eye,t);
    float at=writeAt(seat.w);
    if(k>5.5){
      float from=max(${WHEN.star+.03}+.10*own,at-.60-.45*trait.y),b=(t-from)/(at+.03-from);
      if(b<0.||b>1.)return vec4(0.);
      float u=b*b*(3.-2.*b)*.6+b*.4,bow=sin(3.14159*b);
      vec3 c=vec3(0.,${CROWN},0.),go=to-c,p=c+go*u+vec3(0.,1.,0.)*bow*(.25+.9*trait.z)*(own>.35?1.:-.6)+wander(b*.6+own*3.,trait.y*30.)*.30*bow*wild;
      return vec4(p*size,(.045+.055*trait.z)*smoothstep(0.,.10,b)*(1.-.45*b));
    }
    float off=trait.z<.40?${WHEN.fade+.12}+.30*seat.w+.40*own:at+.02+.9*own*own*own,s=t-off,b=s/(.55+.95*trait.y);
    if(s<0.||b>1.)return vec4(0.);
    vec2 w=windOf(t)*(.25*s+.35*s*s);
    vec3 p=to+vec3(w.x,(.18+.55*own)*s+.42*s*s,w.y)+wander(s*.55+own*5.,trait.y*40.)*(.05+.22*s)*wild;
    return vec4(p*size,(.007+.021*pow(fract(own*17.),3.))*smoothstep(0.,.06,b)*(1.-b));
  }
  if(k>3.5){
    // Snow that flies up where the stem breaks out, that falls off a bough when
    // it unrolls, and off all of them when the star opens.
    float a=seat.x*6.28318,h=seat.y,pick=seat.w,at=pick<.25?${WHEN.grow+.02}:pick<.6?bornAt(h,.5)+.30+.25*own:${WHEN.star+.06}+(1.-h)*.42+.15*own,s=t-at,b=s/(1.0+.7*trait.y);
    if(s<0.||b>1.)return vec4(0.);
    float r=pick<.25?.12:lengthOf(h,.5)*(.45+.55*trait.y),y=pick<.25?.12:rootOf(h)-.05,up=pick<.25?2.2+2.4*trait.z:.5*trait.z,out2=pick<.25?.4+1.5*own:.35;
    vec2 w=windOf(t)*.35*s;
    vec3 p=vec3(cos(a)*(r+out2*s),y+up*s-(pick<.25?3.4:1.5)*s*s*(.6+.4*own),sin(a)*(r+out2*s))+vec3(w.x,0.,w.y);
    p.y=max(.05,p.y);
    return vec4(p*size,(.012+.034*trait.z*trait.z)*(1.-b*b)*smoothstep(0.,.04,b));
  }
  // The burn climbs from the ground, its ash of gold goes on to the star.
  float high=seat.y,s=t-${WHEN.ash}-1.25*(high*.86+.10)-.12*own,b=s/(.40+.35*trait.y);
  if(s<0.||b>1.)return vec4(0.);
  float a=seat.x*6.28318+turn*s*1.1,r=(${2.0}*(1.-high)+.12)*sqrt(seat.w)*(1.+.25*s);
  vec2 w=windOf(t)*.8*s;
  return vec4(vec3(cos(a)*r+w.x,.5+high*4.6+.5*s+1.3*s*s,sin(a)*r+w.y)*size,(.012+.022*trait.z)*(1.-b)*smoothstep(0.,.08,b));
}
`
const crystal1=TONES+gl`
uniform float life,cycle,beyond;
vec4 speck(vec2 f,float speed){
  float r=length(f),k=vTrait.w,t=life*cycle;
  if(r>1.)discard;
  float core=pow(1.-r,2.),x=max(exp(-9.*abs(f.x))*(1.-abs(f.y)),exp(-9.*abs(f.y))*(1.-abs(f.x))),blink=.55+.45*sin((t+beyond)*(3.+5.*vTrait.x)+vTrait.y*50.);
  if(k>5.5){
    // A petal of flame, broad behind and thin in front.
    float w=length(vec2(f.x*(1.5+1.1*f.y),f.y)),fire=smoothstep(1.,.15,w);
    return vec4(mix(deep*1.4,mix(body,glow,.6),fire*fire)*(1.+1.6*fire),fire);
  }
  if(k>3.5&&k<4.5)return vec4(vec3(.62,.74,1.)*.8,core*.85);
  if(k<.5){
    float gold=step(.55,vTrait.y)*smoothstep(${WHEN.star},${WHEN.star+.6},t);
    return vec4(mix(vec3(.55,.70,1.),mix(body,glow,.5),gold)*(.7+.9*gold),core*.75+.25*x*gold);
  }
  return vec4(mix(body,glow,core)*(1.1+1.6*core*blink),min(1.,core*1.2+.5*x*blink));
}
`
export function winter(group,{base,M,roll,crowd,swash,alone,words}){
  const counts=[crowd(430,60),crowd(460,70),crowd(300,40),crowd(420,60),crowd(420,60),alone?crowd(620,90):0,alone?crowd(150,40):0],own=counts.flatMap((n,k)=>Array(n).fill(k))
  const spots=[5,6].flatMap(k=>inkSpots(roll,swash,counts[k])),plain=own.length-spots.length
  // The same dice fall with and without the greeting, so the tree stays the same.
  const rows=own.map((k,i)=>k===0
    ?[[roll.range(-5.4,5.4),roll.next(),roll.range(-5.4,5.4),roll.range(-1,3)],[roll.next(),roll.next(),roll.next(),0]]
    :[i<plain?[roll.next(),roll.next(),0,roll.next()]:spots[i-plain],[roll.next(),roll.next(),roll.next(),k]]),kept=words?rows:rows.slice(0,plain)
  motes(group,{name:'Flakes',...base,mote:M+flake,speck:crystal1,stretch:1.4,copies:copiesOf(kept.length,i=>kept[i])})
}
