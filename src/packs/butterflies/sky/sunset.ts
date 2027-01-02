import {AdditiveBlending} from 'three'
import {copiesOf,mark,motes,surface} from '../../../core/formKit/parts.js'
import {frame} from '../habitat.js'

// Each leaded window consists of an inner ruby, a long lancet and two
// side panes. The tip of each ruby receives the colour of the returning moth.
export const landing=`
float phaseOf(float slot){return turn*slot/uCount+uPattern;}
vec3 landing(float slot){
  float a=phaseOf(slot);
  return vec3(unitAt(a)*vec2(1.47,1.08)+vec2(0.,1.38),-.36+.33*sin(a));
}
`

const glass=frame+landing+`
float pulse(float t){return grow(t-uLaunch-.032,7.8)*outAt(uLaunch+.12,uLaunch+.88,t);}
float strike(float t){return .61*pulse(t)+grow(t-uHit,8.)*outAt(uHit+.19,uHit+1.57,t);}
float echo(float t){return grow(t-uHit-.37,7.)*outAt(uHit+.64,uHit+1.51,t);}
float lead(float t,float slot){return smoothstep(.032*slot,.95+.038*slot,t);}
float closeAt(float t){return smoothstep(uShed+.39,uReturn-.19,t);}
float after(float t){return grow(t-uReturn,4.7);}
float inside(float t){return outAt(uBirth-.13,uLaunch-.15,t);}
float reveal(float t){return smoothstep(.032,.38,t)*outAt(uReturn+.26,uDuration-.075,t);}
vec3 centerOf(float slot,float t){
  float q=lead(t,slot),v=inside(t),j=closeAt(t);
  float a=phaseOf(slot)+uDirection*(1.46*(1.-q)+.47*sin(t*1.6)+.66*strike(t));
  float r=2.+.17*uLayout+1.28*(1.-q)+.71*strike(t)+.82*(1.-v);
  vec3 p=vec3(r*cos(a)*1.13,2.38+.86*(1.-v)+r*sin(a)*.584,-1.89+.31*sin(a*3.+t));
  p.z+=.68*v+1.18*(1.-q)+.31*cos(a)-3.72*(1.-v);
  p.y+=.36*(1.-q)*sin(slot*3.17);
  p=mix(p,landing(slot),j);
  p.xy+=unitAt(phaseOf(slot))*.45*after(t);
  return p;
}
vec3 glassTint(float slot,float piece){
  float f=.5+.5*cos(phaseOf(slot)*2.+uLayout+piece*1.34);
  vec3 violet=mix(uDeep,vec3(.11,.31,.75),.47);
  return mix(mix(violet,uBody,smoothstep(.04,.57,f)),uGlow,smoothstep(.57,1.08,f));
}
`

const panes=glass+`
vec3 surface(vec2 q){
  float slot=seat.x,piece=seat.y;
  float v=inside(uT),j=closeAt(uT),s=strike(uT);
  vec3 c=centerOf(slot,uT);
  vec2 e=normalize(c.xy-vec2(0.,mix(2.38+.86*(1.-v),1.38,j)));
  float limb=seat.z;
  float extent=seat.w*(.91+.091*cos(slot*5.2))*(1.+s*.24-.41*j);
  float l=q.y*2.-1.,w=(1.-abs(l)*.94);
  vec2 bevel=unitAt(turn*q.x+.3927);
  float span=(piece<.5?.47:piece<1.5?.51:.24)*8.2/uCount;
  vec3 p=vec3(l*extent,bevel.x*w*span,bevel.y*w*.152);
  p.x+=piece<.5?-.32*extent:piece<1.5?1.32*extent:.19*extent;
  p.y+=limb*.51*8.2/uCount;
  p.xy=spun(limb*.54)*p.xy;
  p.xy=spun(atan(e.y,e.x))*p.xy;
  float tilt=uDirection*(1.18*(1.-lead(uT,slot))+.26*sin(slot+uT*1.4)+.48*s);
  p.xz=spun(tilt)*p.xz;
  p.z+=.14*piece;
  p.y*=.77+.13*j;
  return c+p;
}
`

const tessera=glass+`
vec4 paint(Hit h){
  float slot=h.seat.x,piece=h.seat.y,l=abs(h.uv.y*2.-1.);
  float light=bell((uT-uBirth+.47-.11*cos(phaseOf(slot)*2.))*3.9);
  float last=bell((uT-uReturn-.061*piece)*5.7);
  float first=lead(uT,slot);
  float hot=.87*light+last+.37*strike(uT);
  float life=reveal(uT)*first*smoothstep(.01,.14,h.pos.y);
  life*=1.-.63*smoothstep(-.09,.21,uT-uBirth)*outAt(.46,.93,uT-uBirth);
  float fade=.16+.84*max(inside(uT),max(closeAt(uT),.56*echo(uT)));
  float edge=abs(cos(turn*h.uv.x+.3927));
  float rail=max(smoothstep(.968,.997,edge),smoothstep(.88,.96,l));
  float inset=bell((edge-.85)*48.)+bell((l-.77)*43.);
  float etch=bell((abs(edge-.36)-.27*sin(l*5.2))*42.);
  vec3 n=h.normal;
  vec3 r=reflect(-h.view,n);
  float shine=bell((r.x+.46*r.y+.31*sin(uT*3.))*13.);
  float tint=strata(h.pos*3.8+r*2.7+uPattern);
  vec3 c=glassTint(slot,piece)*(.31+tint*.83+hot*.85);
  c=mix(c,uDeep*.36,rail)+uGlow*(.48*inset+.14*etch+.24*rail);
  c+=mix(vec3(.41,.78,1.),uGlow,tint)*shine*.89;
  return vec4(c,life*fade*(.62+.32*rail+.23*hot));
}
`

const beams=glass+`
vec3 surface(vec2 q){
  float slot=seat.x;
  vec3 c=centerOf(slot,uT);
  vec3 focus=vec3(0.,uOrigin,-.11);
  if(seat.y>.5)focus=vec3(c.x*1.27,.042,c.z+2.7+.61*uPath);
  vec3 p=mix(c,focus,q.y);
  p.xy+=unitAt(phaseOf(slot)+1.57)*(q.x-.5)*(.82+.21*seat.z)*(1.-.86*q.y);
  return p;
}
`
const transmitted=glass+`
vec4 paint(Hit h){
  float v=h.uv.y,slot=h.seat.x;
  float trough=.38+.62*bell((fract(h.uv.x*6.7+.71*slot)-.42)*5.1);
  float beam=trough*bell((h.uv.x-.5)*3.9);
  float charge=bell((uT-uBirth+.112)*3.29);
  float into=h.seat.y<.5?charge:.31*echo(uT)+.53*bell((uT-uReturn-.14)*3.8);
  float soft=outAt(.89,1.,v);
  vec3 c=mix(glassTint(slot,0.),uGlow,v*.58);
  return vec4(c*(.91+v*v*1.52),reveal(uT)*beam*into*soft);
}
`

const rays=glass+`
vec4 mote(float q){
  float t=q*uDuration,v=(t-seat.y)/seat.z;
  if(v<0.||v>1.)return vec4(0.);
  vec3 c=centerOf(seat.x,t),p=c;
  vec2 e=unitAt(turn*trait.x);
  if(seat.y<uBirth){
    p=mix(c,vec3(0.,uOrigin,0.),v);
    p.xz+=e*.47*sin(3.14*v);
  }else{
    p.xy+=unitAt(phaseOf(seat.x)+trait.x-.5)*v*(1.69+trait.y);
    p.y-=v*v*1.17;p.z+=1.68*v;
  }
  float live=smoothstep(.02,.13,v)*outAt(.59,1.,v);
  return vec4(p,seat.w*live*reveal(t));
}
`
const stars=glass+`
vec4 speck(vec2 f,float speed){
  float glow=bell(length(f)*2.09);
  float spark=bell(min(abs(f.x),abs(f.y))*16.);
  vec3 c=mix(glassTint(vSeat.x,1.),uGlow,.65);
  return vec4(c,(glow+.72*spark)*outAt(.38,1.,length(f)));
}
`
const floor=glass+`
vec4 mark(vec2 p,float r,float a){
  float m=(a-uPattern)*uCount-.51*uT;
  float line=bell((r-2.-.42*cos(m))*16.);
  float petal=bell((r-1.42-.85*cos(m))*2.2);
  float red=.5+.5*sin(m+r);
  float light=inside(uT)+strike(uT)+closeAt(uT);
  vec3 c=mix(uBody,uGlow,red);
  return vec4(c,(.26*line+.34*petal+.14*bell(r*.44))*reveal(uT)*(.23+.81*light));
}
`

export default function sunset(s){
  const {group,detail,own,uniforms,loose,record,roll}=s
  const base={uniforms,detail}
  surface(group,{...base,name:'Leaded glass fan',transparent:true,closed:true,columns:8,rows:detail.pick(16,8,4),
    copies:copiesOf(own.count*4,i=>{
      const k=Math.floor(i/own.count)
      return [[i%own.count,k,k===2?-1:k===3?1:0,[.72,.87,.61,.61][k]],[0,0,0,0]]
    }),
    shape:panes,paint:tessera})
  surface(group,{...base,name:'Converging stained light',transparent:true,flat:true,blending:AdditiveBlending,
    copies:copiesOf(own.count*2,i=>[[i%own.count,i<own.count?0:1,roll.next(),0],[0,0,0,0]]),
    columns:3,rows:3,shape:beams,paint:transmitted})
  motes(group,{...base,name:'Glass dust',fit:true,stretch:1.04,mote:rays,speck:stars,
    copies:copiesOf(loose(2780,440),i=>{
      const birth=i%3===0?roll.range(.47,1.66):i%3===1?record.hit+roll.range(.03,.46):record.home+roll.range(-.11,.3)
      return [[Math.floor(i/3)%own.count,birth,i%3===0?record.birth-birth:roll.range(.49,1.4),
        roll.range(.013,.051)*detail.pick(1,1.29,1.77)],[roll.next(),roll.next(),0,0]]
    })})
  mark(group,{...base,name:'Stained caustics',radius:4.7,blending:AdditiveBlending,paint:floor})
}
