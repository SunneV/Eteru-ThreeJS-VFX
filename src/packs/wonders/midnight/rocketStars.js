import {AdditiveBlending,Vector4} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {air,page} from './rocketPage.js'
import {ballOf,shellOf} from './rocketShells.js'
import {HIGH,WISH} from './timing.js'

export const thrown=gl`
vec3 ballAt(float a,float h){return vec3(vec2(cos(a),sin(a))*sqrt(max(0.,1.-h*h)),h).xzy;}
`
// Everything that draws a trail, in one draw. seat: a place on the page or two
// angles and a reach, what it is. trait: free numbers, the last is its colour.
//   0 on its way into a letter   1 a crumb of a stroke that falls
//   2 fire that drips from a letter   3 the ball   4..7 a star that burst again
const BRANCHES=4
export const flying=thrown+gl`
uniform vec4 shell,branches[${String(BRANCHES)}];
// shell: pull, droop of a trail, how hard the air brakes, how broad they burn.
// branches: heavy stars of the ball that burst once more, and when.
// The ball turns to the eye like the words do, so that a palm or a ring is
// seen as one from every side. It stands behind the letters: what flies
// towards the eye is held back.
vec3 inBall(vec3 k,float id,float s,float old){
  vec3 right,up,front;facing(right,up,front);
  vec3 d=ballAt(k.x,k.y);d=right*d.x+up*d.y+front*d.z*(d.z>0.?.28:1.);
  vec3 p=HEART-front*.8*smoothstep(0.,.3,s)+d*k.z*size*force*(1.-exp(-shell.z*s));
  p.y-=shell.x*s*s+.12*old+shell.y*old*old;
  p.x+=turn*(.16*s*s+.30*old*old);
  return p+wander(s*.5*way+old*.2,id*40.)*wild*(.02+.20*old);
}
`
const fly=air+flying+gl`
// A star of a letter bursts out like all others, brakes and bends into its place.
vec3 toLetter(float s,float at){
  vec3 right,up,front;facing(right,up,front);
  vec2 q=seat.xy;float u=clamp(s/at,0.,1.),w=u*u*(3.-2.*u);
  vec3 d=normalize(ballAt(trait.x*6.2832,trait.z*2.-1.)+right*q.x*.42+up*q.y*.5+front*.35+1e-4);
  vec3 out1=HEART+d*(1.7+1.5*trait.y)*size*(1.-exp(-8.5*s));
  return mix(out1,hang(q,0.),w*w)+wander(s*2.+trait.x,trait.y*31.)*.35*wild*u*(1.-u);
}
vec3 dripped(float a){vec3 p=hang(seat.xy,.03);p.y=max(low,p.y-.10*a-2.1*a*a);p.x+=turn*.20*a*a+.03*sin(a*19.+trait.y*40.)*a;return p;}
vec3 again1(float a,int j){vec4 b=branches[j];vec3 p=inBall(b.xyz,fract(b.x),b.w,0.)+ballAt(seat.x,seat.y)*seat.z*size*(1.-exp(-6.*a));p.y-=.75*a*a;return p;}
`
const lag=detail=>fly+gl`
vec3 surface(vec2 u){
  float s=now()-${WISH.blow},v=u.y;
  if(s<0.)return vec3(0.,-9.,0.);
  vec3 p,b;float wide;
  if(seat.w<.5){
    float end=litAt(seat.z)*(.90+.10*trait.y),a=max(0.,min(s,end)-.14*v);
    if(s-.14>end)return vec3(0.,-9.,0.);
    p=toLetter(a,end);b=toLetter(a+.008,end);wide=.085*(1.-.7*v);
  }else if(seat.w<1.5){
    // Heavy crumbs fall faster and draw a longer line.
    float a=s-freeAt(seat.xy)-.16*seat.z,burn=.75+.85*trait.x;
    if(a<0.||a>burn)return vec3(0.,-9.,0.);
    a=max(0.,a-(.14+.20*trait.x)*smoothstep(0.,.4,a)*v);
    p=fallen(seat.xy,trait.xyz,a);b=fallen(seat.xy,trait.xyz,a+.012)+vec3(0.,1e-4,0.);wide=(.030+.070*trait.x*trait.x)*(1.-.6*v);
  }else if(seat.w<2.5){
    float a=s-seat.z,burn=.42+.40*trait.x;
    if(a<0.||a>burn||s>freeAt(seat.xy)+.1)return vec3(0.,-9.,0.);
    a=max(0.,a-.13*v);
    p=dripped(a);b=dripped(a+.01)-vec3(0.,1e-4,0.);wide=(.030+.045*trait.z)*(1.-.75*v);
  }else if(seat.w<3.5){
    float burn=trait.x,head=min(s,burn);
    if(s>burn+.45)return vec3(0.,-9.,0.);
    float a=mix(head,min(max(0.,s-trait.z),head),v),old=s-a;
    p=inBall(seat.xyz,trait.y,a,old);b=inBall(seat.xyz,trait.y,a+.012,old);wide=mix(.080,.045,v)*shell.w;
  }else{
    int j=int(seat.w-3.5);float a=s-branches[j].w;
    if(a<0.||a>trait.x)return vec3(0.,-9.,0.);
    a=max(0.,a-trait.z*v);
    p=again1(a,j);b=again1(a+.01,j);wide=.052*(1.-.5*v);
  }
  vec3 toEye=eyePoint()-p,side=normalize(cross(b-p,toEye)+1e-5);
  // A round nose, not a cut end.
  return p+side*(u.x-.5)*max(wide,.0036*length(toEye))*sqrt(min(1.,v*${detail.pick('16.','10.','6.')}+.05));
}
`
const burning=page+gl`
uniform float drop;
uniform vec4 branches[${String(BRANCHES)}];
float inside(vec2 p,vec2 half1){vec2 d=abs(p)-half1;return smoothstep(.55,-.15,max(d.x,d.y));}
// Where the greeting and its flag stand the ball steps back, or nobody could
// read them.
float veil(vec3 p,float s){
  vec2 q=vec2(length(p.xz),p.y-${HIGH}+drop);
  return mix(1.,.22,max(inside(q,sheet.xy+.1),step(.01,drop)*inside(q-vec2(0.,sheet.y+2.07),vec2(2.3,1.4)))*smoothstep(.14,.27,s))*mix(1.,.72,smoothstep(.2,.5,s));
}
vec4 paint(Hit h){
  float s=now()-${WISH.blow},v=h.uv.y,x=abs(h.uv.x*2.-1.),line1=pow(max(0.,1.-x),1.6),core=smoothstep(.6,.05,x),k=h.seat.w;
  vec3 flag=flagAt(h.trait.w),rim=rimAt(h.trait.w),hot=heatAt(h.trait.w);
  // At the heart all ways meet: there they stay dim, or it burns to white.
  float away=smoothstep(.25,2.1,length(h.pos-vec3(0.,${HIGH+.3},0.)));
  if(k<.5){
    float head=exp(-v*9.),a=line1*(pow(max(0.,1.-v),1.5)*.55+head)*mix(.06,1.,away);
    return vec4(mix(mix(rim,flag,.6),mix(flag,hot,.6)*1.5,head*core),min(1.,a));
  }
  if(k<1.5){
    float a2=(s-freeAt(h.seat.xy)-.16*h.seat.z)/(.75+.85*h.trait.x),grit=lattice(vec3(v*9.-s*3.,h.trait.y*60.,floor(s*24.)));
    float a=line1*(pow(max(0.,1.-v),1.6)*smoothstep(.25,.75,grit)*.9+exp(-v*12.)*core)*(1.-a2*a2)*smoothstep(0.,.08,a2);
    return vec4(mix(mix(rim,flag,.6),hot*(1.1+.8*h.trait.x),exp(-v*7.)*core),min(1.,a));
  }
  if(k<2.5){
    float a2=(s-h.seat.z)/(.42+.40*h.trait.x),a=line1*(pow(max(0.,1.-v),1.4)*.8+exp(-v*8.)*core)*(1.-a2*a2)*smoothstep(0.,.05,a2);
    return vec4(mix(mix(rim,flag,.7),hot*1.5,exp(-v*5.)*core),min(1.,a));
  }
  if(k>3.5){
    float a2=(s-branches[int(k-3.5)].w)/h.trait.x,grit=lattice(vec3(v*11.-s*5.,h.trait.y*60.,floor(s*22.)));
    float a=line1*(pow(max(0.,1.-v),1.3)*smoothstep(.2,.7,grit)*.9+exp(-v*10.)*core)*(1.-a2*a2)*smoothstep(0.,.07,a2);
    return vec4(mix(flag,hot*1.6,exp(-v*6.)*core),min(1.,a)*.85);
  }
  float burn=h.trait.x,a1=mix(min(s,burn),min(max(0.,s-h.trait.z),min(s,burn)),v),old=s-a1;
  // The trail is a chain of grains that go out one by one.
  float grain=.62*lattice(vec3(a1*66.,h.trait.y*60.,h.uv.x*3.+floor(s*20.)*.4))+.38*lattice(vec3(a1*150.,h.trait.y*30.,h.uv.x*5.+s*9.));
  float cool=exp(-1.9*old)*(1.-smoothstep(burn*.72,burn+.40,s+.25*(h.trait.y-.5)));
  float keep=smoothstep(.78-.85*cool,.98-.52*cool,grain),head=exp(-old*26.)*step(s,burn+.03),blink=mix(1.,step(.35,fract(s*17.+h.trait.y*9.)),smoothstep(burn*.65,burn*.85,s));
  float a=(line1*(.20+.80*keep)*min(1.,cool*1.7)+head*core*blink)*mix(.04,1.,away);
  vec3 col=mix(rim*(.35+1.0*cool),flag*1.15,keep*cool)+mix(flag,hot,.55*smoothstep(.04,.28,s))*1.5*head*blink;
  return vec4(col,min(1.,a)*veil(h.pos,s));
}
`
// What the ball of a country needs in every part that draws a piece of it. Four
// heavy stars burst again while the greeting stands: one behind the flag or
// over the words, the others around it.
export function shellFor(code,{roll,direction},flagged){
  const {pull,droop,brake,width}=shellOf(code),left=direction>0
  const branches=[flagged?[-1.75,.62,2.3,.78]:[-1.5,.93,4.4,.78],[left?.25:2.9,.30,3.7,.62],[left?3.0:.15,-.05,3.8,.95],[left?-.3:3.4,.72,4.2,1.10]].map(([a,h,far,at])=>new Vector4(a+roll.range(-.2,.2),h+roll.range(-.12,.12),far*roll.range(.92,1.05),at+roll.range(-.06,.06)))
  return {shell:{value:new Vector4(pull,droop,brake,width)},branches:{value:branches}}
}
// Neighbours on a stroke let go together and stay together: three numbers that
// a place has in common with them, and a little of its own.
export function clump(i,roll){
  const at=Math.floor(i/6)*7.13,fix=k=>Math.abs(Math.sin(at*12.99+k*78.2)*43758.5)%1
  return [Math.pow(roll.next(),1.6),fix(1)*.86+roll.next()*.14,fix(2)*.8+roll.next()*.2]
}
// `writing`: turn of every place, and the places from which fire drips.
// `flagged`: does a flag stand over it.
export function stars(w,{code,places,writing:{turn,lows},hue,flagged}){
  const {group,own,H,uniforms,detail,roll,thin}=w,free=last=>[roll.next(),roll.next(),roll.next(),last],branches=uniforms.branches.value
  const letters=thin(places.map((p,i)=>[p,i]).filter((_,i)=>i%2===0)).map(([p,i])=>[[p[0],p[1],turn[i],0],free(p[2])])
  // Under a flag the ball burns out sooner.
  const round=thin(ballOf(code,{...own,count:own.count*8},roll,hue)).map(({at,burn,lag,hue})=>[[...at,3],[burn*(flagged?.72:1),roll.next(),lag*(flagged?.75:1),hue]])
  const heavy=branches.map((b,j)=>[[b.x,b.y,b.z,3],[b.w,b.x-Math.floor(b.x),.5,(j+.5)/BRANCHES]])
  const burst=thin(branches.flatMap((_,j)=>Array.from({length:30},(_,i)=>[[i*2.39996,1-2*(i+.5)/30,roll.range(.8,1.35)*(j?1.15:1.4),4+j],[roll.range(.45,.75),roll.next(),roll.range(.16,.26),(j*.37+(i%2)*.5)%1]])))
  const crumbs=thin(places.map((_,i)=>i)).map(i=>[[places[i][0],places[i][1],roll.next(),1],[...clump(i,roll),places[i][2]]])
  const drips=thin(Array.from({length:own.count*2},(_,i)=>{const p=places[lows[Math.floor(roll.next()*lows.length)]];return [[p[0],p[1],roll.range(.42,WISH.fall-WISH.blow),2],free(p[2])]}))
  const all=[...letters,...round,...heavy,...burst,...crumbs,...drips]
  surface(group,{name:'Stars',columns:1,rows:detail.pick(26,16,9),uniforms,detail,transparent:true,blending:AdditiveBlending,order:5,
    copies:copiesOf(all.length,i=>all[i]),shape:H+lag(detail),paint:H+burning})
}
