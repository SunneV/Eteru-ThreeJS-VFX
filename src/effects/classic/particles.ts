import {particleConditions as variant} from '../particleVariants.js'
import {lcg} from '../../core/rng.js'
import * as T from 'three';
import {stepsParticles,dustParticles,rainParticles,windParticles,motesParticles} from './particleAir.js'
import {rippleParticles,splashParticles,waterfallParticles,fountainParticles,waveParticles} from './particleWater.js'
import {flameParticles,sparksParticles,burstParticles,shardsParticles} from './particleFire.js'
import {particleEmitter} from './particleEmitter.js'

const recipes=new Map(Object.entries({
  steps:stepsParticles,
  dust:ctx=>dustParticles(ctx,{dusty:true}),
  smoke:dustParticles,
  mist:ctx=>dustParticles(ctx,{fog:true}),
  rain:rainParticles,
  snow:ctx=>rainParticles(ctx,{snow:true}),
  wind:ctx=>windParticles(ctx,{wind:true}),
  leaves:windParticles,
  motes:motesParticles,
  fireflies:ctx=>motesParticles(ctx,{bugs:true}),
  stars:ctx=>motesParticles(ctx,{stars:true}),
  ripple:rippleParticles,
  splash:splashParticles,
  waterfall:waterfallParticles,
  fountain:fountainParticles,
  wave:waveParticles,
  flame:flameParticles,
  sparks:sparksParticles,
  burst:burstParticles,
  shards:shardsParticles
}))
const filmDensity=new Map(Object.entries({
  wind:2.55,motes:2.55,fireflies:2.55,stars:2.55,shards:2.55,leaves:1.65
}))

// Analytic, instanced particles. Only time and wind change after construction.
// All trajectories depend on absolute time, so seeking and offline renders agree.
export function particles(group, recipe) {
  const {kind, id=1, seed=1, colors, style='stylized', density=1, turbulence=1, mod=false} = recipe;
  const film=style==='cinematic'
  const coarse=recipe.quality==='eco'||recipe.lod>=2
  const smoothness=[1,.84,.62,.44][recipe.lod]??1
  const boost=film&&filmDensity.get(kind)
  const extraCount=boost?(recipe.quality==='eco'?1.3:boost):1
  const u = {
    time:{value:0}, wind:{value:new T.Vector2()}, code:{value:id}, turb:{value:turbulence},
    mode:{value:film||style==='natural'?0:style==='toon'?2:1}, extra:{value:mod?1:0},
    base:{value:new T.Color(colors[0])}, mid:{value:new T.Color(colors[1])}, tip:{value:new T.Color(colors[2])},
    grain:{value:null}
  };
  const random = lcg(((seed|0) ^ Math.imul(id,456791)) >>> 0);
  const emit=particleEmitter(group,u,{kind,density,mod,smoothness,extraCount,random})
  const ripples = (count=5) => emit(count,`
    r=fract(t*.61+i);
    flatOnGround=true;
    float rad=.1+2.35*pow(r,.74);
    sz=vec2(rad);
    p.y=.047+.01*e;
    p.xz+=wind*r*.038;
    alpha=fade(r)*(.95-.32*extra);
    if(${variant.raisedRings})p.y=1.6;
    if(${variant.risingRings})p.y+=1.8*r;
  `,ring,3);
  const surface=()=>emit(1,`
    flatOnGround=true;p.y=.028;sz=vec2(2.42);
  `,`
    vec2 uv=q*3.1+wind*.07*time;
    float n=n2(uv+time*.34)+.5*n2(uv*2.1-time*.51);
    float rad=l+.12*n;
    float wave=.5+.5*sin(n*14.+rad*19.-time*2.);
    float foam=smoothstep(.90,.99,wave);
    col=palette(.14+.24*wave+.34*foam+.16*n);
    alpha*=edge(.98,rad)*(.74+.22*foam);
  `,1,1,true);
  const droplets=(count=130)=>emit(count,`
    r=fract(t*(.8+.51*b)+a);
    p.xz=polar(tau*c)*(.21+r*(.7+1.6*d))+wind*r*r*.12;
    p.y=.06+bell(r)*(.13+.8*e);
    sz=vec2(.022+.044*f,.039+.055*f);
    vec2 outflow=polar(tau*c)*(.7+1.6*d)+wind*.24*r;
    vec3 velocity=mat3(modelViewMatrix)*vec3(outflow.x,(4.-8.*r)*(.13+.8*e),outflow.y);
    angle=-atan(velocity.x,velocity.y+.00001);
    alpha=fade(r);h=.52+.47*b;
  `,drop,8);
  const embers=(count=136)=>emit(count,`
    r=fract(a+t*(.4+.42*b));
    float high=r*(2.5+2.1*e);
    float turn=tau*(c+r*(.29+e*.24));
    float rad=(.2+1.2*f)*(.48+r);
    if(${variant.tallEmberSpiral}){
      turn=tau*(a+c+r*1.14);
      rad=(.44+d*.68)*(1.+r*1.63);
      high=r*5.25;
    }
    p.xz=polar(turn)*rad+(wind*.24*r*r)+polar(t*2.+b*tau)*.09*turb;
    p.y=.04+high;
    angle=atan((.72*sin(turn)-wind.x*.16),1.);
    sz=vec2(.027+.057*d,.046+.1*d)*(1.-r*.58);
    h=.5+.5*f;alpha=fade(r)*(.83+.17*cos(t*13.+c*17.));
  `,ember,10);

  recipes.get(kind)?.({recipe,film,mod,coarse,emit,glow,star,drop,ember,bubbles,foamBand,cloud,ring,ripples,surface,droplets,embers})
  return (t,wx=0,wz=0) => {
    u.time.value=t;
    u.wind.value.set(wx,wz);
  };
}

const glow=`
    float g=max(0.,1.-l);
    col=mix(col,tip,smoothstep(.35,.91,g));
    alpha*=g*g;
  `;
const star=`
    float glint=abs(q.x*q.y)*46.+l;
    float core=edge(.94,glint);
    float glow=max(0.,1.-l);
    col=mix(col,tip,core);
    alpha*=core+glow*glow*(mode==2.?.15:.85);
  `;
// The head is a sphere and the wake a tapered capsule. The apparent normal
// gives a separate sky reflection, transmitted light and caustic at the rim.
const drop=`
    float stretch=sat(.21+.74*k+.28*abs(2.*r-1.));
    vec2 p=q*vec2(1.,.94);
    float head=length(p-vec2(0.,.19))-.65;
    float tail=length(p-vec2(0.,clamp(p.y,-.79*stretch,.17)))-(.43+.4*p.y)*stretch;
    float d=min(head,tail)-.16*pow(sat(1.-abs(head-tail)/.64),2.);
    float f=sat(1.+d*1.63);
    float caustic=edge(.123,abs(d+.14))*(.36+.6*sat(.28-p.y));
    float spec=edge(.13,length((p-vec2(-.28,.45))*vec2(1.13,.77)));
    float rim=edge(.052,abs(d+.038));
    if(mode==2.){
      col=mix(base,mid,step(.03,p.y-f*.18));
      col=mix(col,tip,sat(caustic*.8+spec+rim*.58));
      alpha*=.96;
    }else{
      col=mix(base,mid,.39+.47*sat(.46+p.y-.58*f));
      col=mix(col,palette(h),.29)+tip*(.4*f*f+caustic*.75+1.57*spec+.32*rim);
      alpha*=.58+.39*f+spec;
    }
    alpha*=edge(0.,d);
  `;
const ember=`
    float g=max(0.,1.-l);
    float d=length(vec2(q.x,q.y-clamp(q.y,-.45,.42)))-(.17+.088*q.y);
    float core=edge(.01,d);
    col=mix(mid,palette(.65+.4*h),core)*(.84+.76*edge(-.07,d));
    alpha*=.72*g*g+core;
  `;
// Foam islands with little concave gaps. The same field is used at the
// waterline, along the splash membrane and at the breaking lip of a wave.
const bubbles=`
    vec2 z=vec2(q.x*1.64,q.y*1.47);
    float a=length(z-vec2(.33,.22))-.74;
    float b=length(z-vec2(-.51,.06))-.61;
    float c=length(z-vec2(.07,-.39))-.65;
    float field=min(a,min(b,c));
    float rims=min(abs(a+.08),min(abs(b+.08),abs(c+.08)));
    float glint=edge(.085,rims);
    col=mix(mid,tip,sat(.34+.6*q.y+glint*.71));
    alpha*=edge(.0,field)*(.36+.51*glint+.14*sat(q.y+.5));
  `;
const foamBand=`
    float across=abs(q.y);
    float ripple=.11*sin(14.*q.x-7.*time+k*19.)+.043*sin(35.*q.x+k*13.);
    float distanceToLip=across-.78-ripple;
    float reflected=edge(.08,abs(distanceToLip+.13));
    float fillet=edge(.07,abs(q.y-.31-ripple));
    col=mix(palette(h*.68),tip,sat(reflected+fillet*.49+across*.23));
    alpha*=edge(0.,distanceToLip);
  `;
const cloud=`
    vec2 u=q*2.7+vec2(k*77.,-time*.43);
    float n=n2(u)*.53+n2(u*2.3+time*.36)*.3+n2(u*4.9)*.17;
    float dist=l-(n-.5)*.49;
    float z=sat(1.-dist+.16*q.y);
    col=mix(palette(h*.68),tip,(.1+.52*n)*z);
    if(mode==2.){
      alpha*=edge(.77,dist)*.89;
      col=palette(h*.44+step(.52,z)*.28+step(.69,z)*.17);
    }else{
      alpha*=mode==1.?smoothstep(.02,.49,1.-dist)*(.42+.66*n):sat((1.-l)*1.6*n+.48*n-.29)*edge(1.,l);
    }
  `;
const ring=`
    float a=atan(q.y,q.x);
    float wave=sin(a*5.+time*2.7+k*17.)+.43*sin(a*13.-time*2.);
    float d=l-.84-(.011+.009*turb)*wave;
    float mainRing=edge(.024,abs(d));
    float broken=edge(.009,abs(d+.109+.021*wave))*smoothstep(-.64,.18,wave);
    float wake=edge(.007,abs(d-.058))*(.48+.38*sin(17.*a+time*3.));
    float bead=length(vec2(fract(a*7.63944)-.5,d*9.+.39));
    float foam=edge(.21,bead)*smoothstep(-.38,.73,wave);
    col=mix(mid,tip,sat(.27+.26*cos(a*3.+r*tau)+foam+.43*mainRing));
    alpha*=mainRing+.83*broken+wake+foam+.21*max(0.,1.-l);
  `;
