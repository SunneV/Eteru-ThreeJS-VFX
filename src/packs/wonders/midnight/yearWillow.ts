import {AdditiveBlending} from 'three'
import {copiesOf,motes,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {HIGH} from './timing.js'
import {COUNTRIES,nation,nationColours,starColour} from './yearFlags.js'
import {ball} from './yearShells.js'
import {BLOW,heat,LAST} from './yearTime.js'

// The great willow into which the year bursts. A branch is one star: its glow
// stays where it flew, sinks, is blown about and goes out grain by grain.
// How it opens: a round dome, a palm of bundled fronds, a crown of two tiers.
// Each gives a direction (angle, height) and a share of the way.
const opens=[
  (i,u,roll)=>[i*2.39996+roll.range(-.12,.12),1.0-1.30*u,1],
  (i,u,roll,fronds)=>{const k=i%fronds,h=.94-1.10*(k+.5)/fronds;return [k*2.39996+roll.range(-.17,.17)/Math.sqrt(1.05-h*h),h+roll.range(-.10,.10),roll.range(.82,1.10)]},
  (i,u,roll)=>i%2?[i*2.39996,1-.52*u,1.10]:[i*2.39996+roll.range(-.2,.2),.16-.50*u,.98]
]
// seat: its place on a stroke, two angles. trait: metres it flies, seconds it
// burns, the number of its colour and behind the point a free one, free.
const great=ball+gl`
vec3 aimOf(vec4 seat){
  vec3 d=ballOf(seat.z,seat.w);
  // A low branch in front of the lens would hide the rest. The high ones pass
  // over the head of the viewer.
  d.z*=d.z>0.?mix(.40,.95,smoothstep(.25,.75,d.y)):.85;
  return d*vec3(1.08,1.+.45*max(0.,d.y),1.);
}
vec3 starAt(vec4 seat,float reach,float s){
  vec3 p=vec3(seat.x,${HIGH}+seat.y,0.)+aimOf(seat)*reach*size*(1.-exp(-2.5*s));
  // It is thrown out, hangs over, and comes down over the whole width.
  p.y-=1.22*s*s/(1.+.20*s);
  p+=wander(s*.27,seat.z*7.+reach)*.16*s*wild;
  p.x+=turn*.05*s*s;
  return p;
}
vec3 leftAt(vec4 seat,vec4 trait,float s,float old){
  vec3 p=starAt(seat,trait.x,s);
  p.y-=.14*old+.055*old*old;
  p+=wander(s*.31*way+old*.12,fract(trait.z)*40.)*wild*(.012+.060*old)*vec3(1.,.5,1.);
  p.y=max(p.y,.03);
  return p;
}
// Metres across: the hot line, and under it the veil of sparks that it sheds.
vec2 acrossOf(vec4 trait,float old,float far){
  return vec2(max((.046+.030*old)*(.55+.9*trait.w),.0034*far),mix(.30,1.45,trait.w*trait.w)*(1.-exp(-.55*old)));
}
`
const branch=great+gl`
vec3 surface(vec2 u){
  float t=now()-${BLOW},burn=trait.y;
  if(trait.x<0.){
    // A beam: light that pushes out of the cracks while the year holds its
    // breath, and shoots out when it breaks.
    float on=.30*smoothstep(-.55+.3*trait.w,-.02,t)+1.1*(1.-exp(-16.*max(0.,t)));
    if(on<=0.||t>.55)return vec3(0.,-9.,0.);
    vec3 go=normalize(ballOf(seat.z,seat.w)*vec3(1.,1.,.5)+vec3(0.,0.,.25)),p=vec3(seat.x,${HIGH}+seat.y,.1)+go*u.y*-trait.x*on,toEye=eyePoint()-p;
    return p+normalize(cross(go,toEye)+1e-5)*(u.x-.5)*(.05+.62*u.y*min(1.,on))*(.5+trait.w);
  }
  if(t<0.)return vec3(0.,-9.,0.);
  float head=min(t,burn),tail=max(0.,t-(1.9+1.2*trait.w)),s=mix(head,min(tail,head),u.y),old=t-s;
  vec3 p=leftAt(seat,trait,s,old),go=leftAt(seat,trait,s+.02,old)-leftAt(seat,trait,max(0.,s-.02),old),toEye=eyePoint()-p;
  // The lower side of the strip hangs down and is blown aside.
  vec2 across=acrossOf(trait,old,length(toEye));
  p+=normalize(cross(go,toEye)+1e-5)*(cos(seat.z)<0.?-1.:1.)*(u.x-.5)*across.x+vec3(.30*turn+.25*wild*sin(s*3.+seat.z),-1.,.2)*u.x*across.y;
  p.y=max(p.y,.03);
  return p;
}
`
const branchFire=great+heat+nation+gl`
vec4 paint(Hit h){
  float own1=fract(h.trait.z),t=now()-${BLOW},burn=h.trait.y,x=abs(h.uv.x*2.-1.);
  float head=min(t,burn),tail=max(0.,t-(1.9+1.2*h.trait.w)),s=mix(head,min(tail,head),h.uv.y),old=t-s;
  vec2 across=acrossOf(h.trait,old,length(vEye-h.pos)),g=vec2(s*64.,h.uv.x*(across.x+across.y)*19.+own1*90.),grid=max(fwidth(g),vec2(1e-4));
  if(h.trait.x<0.){
    float v=h.uv.y,dust=lattice(vec3(own1*60.,v*3.-now()*3.,h.uv.x*2.)),l=pow(1.-x,1.8)*pow(1.-v,1.6)*smoothstep(0.,.06,v)*(.35+.9*dust);
    l*=t<0.?.40:exp(-6.*t);
    return vec4(mix(mix(deep,body,.75),mix(body,glow,.6),l*2.)*1.7,min(1.,l*force)*smoothstep(.55,.35,t));
  }
  float end=1.-smoothstep(${LAST-BLOW-1.9},${LAST-BLOW-.45},t+.9*(own1-.5)),cool=exp(-.44*old)*end;
  // No line but a chain of grains of many sizes, which drift asunder, wink and
  // go out one by one.
  float d=h.uv.x*(across.x+across.y);x=min(1.,abs(d/across.x*2.-1.));
  float grain=lattice(vec3(s*88.+x*2.,own1*60.,floor(t*18.)*.35)),fine=lattice(vec3(s*205.,own1*30.+x*3.,t*7.));
  float keep=smoothstep(.88-.95*cool,1.16-.62*cool,grain+.42*fine),lead=(.30+.9*fract(own1*13.))*mix(1.,.30,smoothstep(.7,1.7,t))*exp(-old*mix(34.,11.,fract(own1*29.)))*step(t,burn+.1),young=exp(-3.6*t);
  float line=pow(1.-x,2.),core=smoothstep(.55,.05,x);
  float a=(line*(.24+.80*keep)+core*keep*.45)*min(1.,cool*2.2)+lead*line+young*line*.5;
  // The veil: every spark keeps its share of the way down and goes out alone.
  vec2 i=floor(g);vec3 c=cellular3(vec3(i,floor(own1*900.)));
  vec2 off=(g-i-.15-.7*c.xy)/grid*vec2(1.,.62);
  float r=.75+1.0*c.z*c.z*c.z,lives=.5+3.4*c.x*c.z,down=clamp((d-across.x*.5)/max(across.y,.01),0.,1.);
  float shed=exp(-dot(off,off)/(r*r))*smoothstep(lives,lives*.6,old)*(.25+.75*step(.4,fract(t*(5.+6.*c.y)+c.x*17.)))*smoothstep(0.,.3,old)*(1.-down*down)*step(across.x*.6,d)*end;
  a+=shed*1.35+.075*exp(-.7*old)*(1.-down)*(1.-down)*smoothstep(0.,.25,old)*end*(.4+.9*grain);
  // The heart clears soon, so that the year can still be read in it.
  vec2 heart=abs(h.pos.xy-vec2(0.,${HIGH}))/vec2(wide+.5,1.7);
  a*=mix(1.,.30,smoothstep(1.25,.75,max(heart.x,heart.y))*smoothstep(.10,.55,t));
  a*=mix(1.,smoothstep(.10,.50,s),smoothstep(.12,.6,t))*(.55+.75*fract(own1*7.));
  if(a<.006)discard;
  float hot=max(cool*(.36+.60*keep)*(1.-.4*step(across.x,d))+.95*lead+.22*young,shed*(.42+.55*c.z));
  // The sky is gold. For its first second every star still carries the colour
  // of a country at its tip.
  float tip=min(1.,1.25*exp(-old*4.2))*smoothstep(.04,.22,t)*smoothstep(1.8,1.0,t);
  return vec4(mix(cooling(min(1.15,hot)),nationFire(h.trait.z,.40+.40*hot),tip),min(1.,a*force));
}
`
// What flies loose. trait.x: above zero the way of a branch, out of which a
// grain falls, waits and snaps, most of them low over the ground; 0 a spark of
// the blow itself; -1 a piece of the figures; from -2 down the way of a branch
// whose star breaks once more and opens a small flower in the colour of its
// country. The last number carries the colour before its point.
const crackle=great+gl`
vec4 mote(float l){
  float own1=fract(trait.w),t=l*cycle-${BLOW};
  if(trait.x<-1.5){
    float when=1.0+.75*fract(seat.z*3.71),s=t-when,b=s/(.75+.45*own1);
    if(b<0.||b>1.)return vec4(0.);
    vec3 from=starAt(seat,-trait.x-2.,when);
    // Its heart is one short flash.
    if(trait.y<0.)return vec4(from,.60*exp(-8.*s)*(1.-b));
    vec3 p=from+ballOf(trait.y*6.2832,trait.z*2.-1.)*(6.2+1.6*own1)*(1.-exp(-3.4*s))/3.4;
    p.y-=.75*s*s;
    return vec4(p,(.040+.034*own1)*(1.-b*b)*smoothstep(0.,.03,s)*mix(1.,step(.4,fract(l*cycle*15.+own1*17.)),smoothstep(.45,.6,b)));
  }
  if(trait.x<.5){
    bool lump=trait.x<-.5;
    float b=t/(lump?.55+.9*trait.y:.45+1.35*trait.y*trait.y);
    if(b<0.||b>1.)return vec4(0.);
    vec3 d=ballOf(seat.z,seat.w)*vec3(1.2,1.,.9)+vec3(seat.x*.10,seat.y*.25,lump?.35:0.);
    vec3 p=vec3(seat.x,${HIGH}+seat.y,0.)+d*(lump?1.6+6.5*trait.z*trait.z:3.+17.*trait.z*trait.z)*(1.-exp(-3.2*t))/3.2+wander(t*.8,own1*40.)*.35*t;
    p.y=max(p.y-(lump?2.2:1.1)*t*t,.03);
    return vec4(p,(lump?.045+.075*own1*own1:.012+.034*own1*own1*own1)*(1.-b*b)*smoothstep(0.,.02,t)*(lump?1.:.6+.4*sin(l*cycle*31.+own1*50.)));
  }
  float left=.25+2.4*trait.z,s=t-left,b=s/(.9+1.3*trait.y);
  if(b<0.||b>1.)return vec4(0.);
  vec3 p=starAt(seat,trait.x,left)+wander(s*.45,trait.y*50.)*.30*s;
  p.y=max(p.y-.5*s-.55*s*s,.03);
  float low=smoothstep(5.,.4,p.y),at=.62+.25*own1,snap=smoothstep(at-.02,at,b)*smoothstep(at+.12,at+.03,b);
  return vec4(p,(.008+.012*own1)*(1.-b)*(.35+.65*step(.4,fract(l*cycle*13.+trait.y*17.)))+snap*(.022+.060*low*own1))*vec4(1.,1.,1.,smoothstep(${LAST},${LAST-.5},l*cycle));
}
`
const speck=heat+nation+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f),own1=fract(vTrait.w);
  if(vTrait.x<-.5&&vTrait.x>-1.5){
    // A piece of a stroke: a jagged coal with fire in its cracks.
    float n=lattice(vec3(f*2.3,own1*50.)),e=.45+.75*n-r;
    if(e<0.)discard;
    float vein=pow(1.-abs(2.*lattice(vec3(f*4.,own1*90.))-1.),4.);
    return vec4(cooling(.22+.55*vein+.50*smoothstep(.22,.0,e)),smoothstep(0.,.10,e));
  }
  if(r>1.)discard;
  float cross1=max(exp(-13.*abs(f.x))*(1.-abs(f.y)),exp(-13.*abs(f.y))*(1.-abs(f.x))),core=pow(1.-r,2.5);
  vec3 c=vTrait.x<-1.5||fract(own1*9.)>.75?nationFire(vTrait.w,.55+.6*core):cooling(.50+.60*core);
  return vec4(c*(1.+.6*cross1),min(1.,core+.55*cross1*smoothstep(1.,.5,r)));
}
`
export function willow(w,drawn){
  const {group,uniforms,detail,H,M,crowd,thin,own}=w,{roll}=own,count=own.stars,rows=thin(Array.from({length:count},(_,i)=>{
    const [x,y]=roll.pick(drawn.places),[angle,high,share]=opens[own.layout](i,(i+.5)/count,roll,own.count>>1),h=Math.max(-.98,Math.min(.98,high))
    return [[x,y,angle,h],[(i%5?roll.range(8.0,10.6):roll.range(3.0,5.0))*share,roll.range(2.4,3.5),roll.next(),roll.next()]]
  })),land=roll.int(0,COUNTRIES-1),share=rows.length/COUNTRIES
  // The tips are a wreath of countries: seen from the front, every part of it
  // has the colours of one flag.
  const phase=([[,,a,h]])=>Math.atan2(h,Math.cos(a)*Math.sqrt(1-h*h))+(h<0&&Math.cos(a)<0?6.2832:0)
  rows.sort((a,b)=>phase(b)-phase(a)).forEach((row,i)=>{
    const u=i/share%1,n=starColour((land+Math.floor(i/share)*7)%COUNTRIES,u,u,Math.floor(u*9)%3===1)
    row[1][2]=n+.02+.96*row[1][2]
  })
  const beams=Array.from({length:detail.pick(46,30,16)},(_,i)=>{const [x,y]=roll.pick(drawn.places);return [[x,y,i*2.39996,roll.range(-.75,.95)],[-roll.range(3,8),0,roll.next(),roll.next()]]})
  const all=[...rows,...beams],paints={...uniforms,nations:{value:nationColours()}}
  surface(group,{name:'Willow',columns:1,rows:detail.pick(64,38,22),uniforms:paints,detail,copies:copiesOf(all.length,i=>all[i]),
    shape:H+branch,paint:H+branchFire,transparent:true,blending:AdditiveBlending,order:4})
  // Long branches that go up, taken evenly from all around.
  const high=rows.filter(([[,,,h],[way]])=>h>.05&&way>6),PETALS=30
  motes(group,{name:'Crackle',uniforms:paints,detail,mote:M+crackle,speck,stretch:2.2,copies:copiesOf(crowd(3600,260),i=>{
    if(i%4===0&&high.length){
      const n=i>>2,[seat,[way,,colour]]=high[Math.floor(n/PETALS)*11%high.length]
      return [seat,[-2-way,n%PETALS?roll.next():-1,roll.next(),Math.floor(colour)+.02+.96*roll.next()]]
    }
    const [seat,[way,,colour]]=rows[i%rows.length],own=Math.floor(colour)+.02+.96*roll.next()
    if(i%5>1)return [seat,[way,roll.next(),roll.next(),own]]
    const [x,y]=roll.pick(drawn.places)
    return [[x,y,roll.range(0,6.283),roll.range(-.7,1)],[i%20<2?-1:0,roll.next(),roll.next(),own]]
  })})
}
