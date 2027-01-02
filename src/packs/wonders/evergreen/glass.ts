import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {inked,tree,WHEN} from './tree.js'

// Baubles. seat: height, angle and number of the bough, place along it.
// trait: radius, own number, drawing, colour.
const drop=tree+gl`
float hungFor(vec4 seat,vec4 trait,float t){return t-hangAt(seat.x,seat.z)-.12*trait.y;}
vec3 surface(vec2 u){
  float t=now(),s=hungFor(seat,trait,t),own=trait.y;
  if(s<=0.)return vec3(0.,-9.,0.);
  vec3 c=boughAt(seat.x,seat.y,seat.z,seat.w,t);
  float grown=sprung(s*1.25),r=trait.x*grown,melt=exp(-2.6*s),cord=(.035+.05*own)*smoothstep(.1,.8,s),a=u.x*6.28318,v=u.y;
  // It hangs from its bough and swings after it.
  vec2 w=windOf(t-.55-.3*own)*.30+vec2(sin(live(t)*2.3+own*40.),cos(live(t)*2.05+own*27.))*.07*wild+vec2(cos(own*50.),sin(own*50.))*.55*exp(-1.1*s)*sin(5.6*s);
  float hit=t-${WHEN.star}-(1.-seat.x)*.42;
  if(hit>0.)w+=vec2(cos(seat.y),sin(seat.y))*.55*exp(-1.3*hit)*sin(5.2*hit);
  vec3 down=normalize(vec3(w.x,-1.,w.y)),x=normalize(cross(vec3(0.,0.,1.),down)),z=cross(down,x),round1=x*cos(a)+z*sin(a);
  if(v<.1)return (c+down*cord*v*10.+round1*max(.0035,.0011*length(eyePoint()-c)))*size;
  if(v<.2)return (c+down*(cord+r*.20*(v-.1)*10.)+round1*r*.26)*size;
  float b=mix(.26,3.14159,(v-.2)/.8),tail=step(3.5,trait.z);
  // Molten glass is long and thin above, then it draws itself round.
  float wide=sin(b)*(1.-.55*melt*(.5+.5*cos(b)))*(1.-.22*tail*smoothstep(1.5,3.1,b)),long1=(1.-cos(b))*(1.+1.1*melt)+tail*.75*pow(max(0.,-cos(b)),3.);
  return (c+down*(cord+r*(.16+long1))+round1*r*wide)*size;
}
`
const glass=inked(tree)+gl`
uniform vec3 dyes[4];
float hungFor(vec4 seat,vec4 trait,float t){return t-hangAt(seat.x,seat.z)-.12*trait.y;}
vec4 paint(Hit h){
  float t=now(),s=hungFor(h.seat,h.trait,t),v=(h.uv.y-.2)/.8,kind=h.trait.z,own=h.trait.y;
  vec3 p=h.pos/size;
  float left=leftOf(p.y,lattice(p*6.),t);
  if(left<0.)discard;
  int which=int(h.trait.w+.5);
  vec3 dye=which<1?dyes[0]:which<2?dyes[1]:which<3?dyes[2]:dyes[3],gold=mix(body,glow,.25);
  float a=h.uv.x*6.28318,facing=max(0.,dot(h.normal,h.view)),edge=pow(1.-facing,3.);
  if(v<0.){
    // A crimped cap of tin with a loop of wire.
    float crimp=.62+.38*cos(a*13.),cap=step(.1,h.uv.y),lip=smoothstep(.165,.19,h.uv.y);
    vec3 col=gold*(.10+1.1*pow(max(0.,dot(h.normal,normalize(KEY+h.view))),12.)+.42*keyed(h.normal))*mix(1.,mix(crimp,1.25,lip),cap);
    col+=gold*1.2*lampsOn(p,t);
    return vec4(burnt(col,left),1.);
  }
  float draw=0.;
  if(kind<.5)draw=0.;
  else if(kind<1.5)draw=smoothstep(.10,.06,abs(abs(v-.5)-.13))+smoothstep(.045,.02,abs(v-.5));
  else if(kind<2.5){vec2 q=vec2(fract(a*.95493+floor(v*6.)*.5)-.5,fract(v*6.)-.5);draw=smoothstep(.25,.17,length(q))*step(.16,v)*step(v,.86);}
  else if(kind<3.5)draw=smoothstep(.06,.03,abs(fract(a*.95493+v*1.6*turn)-.5)-.10);
  else draw=smoothstep(.08,.04,abs(v-.42+.09*abs(fract(a*1.2732)-.5)*2.-.05));
  vec3 second=mix(gold,vec3(.8,.86,.95),step(.5,fract(own*7.))),under=mix(dye,second,draw*.85);
  // A brush line of gold runs around every drawing, dots sit between.
  under=mix(under,mix(gold,glow,.35)*1.1,.9*smoothstep(.0,.35,draw)*smoothstep(1.,.65,draw)*step(kind,3.7));
  if(kind>.5&&kind<1.5){vec2 q=vec2(fract(a*1.9099)-.5,(v-.5)*3.2);under=mix(under,second,smoothstep(.22,.15,length(q*vec2(.55,1.)))*step(.13,abs(v-.5)*0.+.2));}
  if(kind<.5){
    // A crystal of six arms on plain glass.
    vec2 q=vec2(abs(fract(a*.63662)-.5)*2.,(v-.52)*2.6);float r1=length(q),b=abs(mod(atan(q.y,q.x)+.5236,1.0472)-.5236),along1=r1*cos(b),off=r1*sin(b);
    float arm=min(off,min(abs(off-.55*(along1-.30))+step(along1,.30)+step(.46,along1),abs(off-.55*(along1-.48))+step(along1,.48)+step(.62,along1)));
    under=mix(under,second,smoothstep(.045,.018,arm)*step(r1,.74));
  }
  // The night, the snow and the lamps mirrored in a ball of glass.
  vec3 r=reflect(-h.view,h.normal);
  float sky=smoothstep(-.1,.9,r.y),ground=smoothstep(.05,-.7,r.y),lamps=lampsOn(p,t),star=starOn(p,t);
  vec3 seen=mix(vec3(.05,.05,.07),vec3(.05,.10,.22),sky)+vec3(.16,.20,.28)*ground+vec3(.75,.85,1.)*smoothstep(.90,.985,dot(r,KEY))*1.5;
  vec3 g=r*3.1+own*9.;vec3 cell1=cellular3(floor(g)+7.);
  float bulbs=smoothstep(.26,.06,length(fract(g)-.5-.35*(cell1-.5)))*step(.45,cell1.y);
  seen+=mix(body,glow,.5)*(bulbs*(.10+2.0*lamps)+1.6*star*smoothstep(.55,.95,r.y));
  vec3 col=under*(.10+.50*keyed(h.normal)+.35*pow(1.-facing,1.5))+under*body*1.5*lamps+under*glow*1.3*star+seen*mix(under*1.7+.05,vec3(1.),.10+.80*edge)*(1.-.5*draw);
  // Fresh from the wood it is still hot.
  float hot=exp(-1.7*s);
  // Fine snow stays on its shoulders.
  float dust=smoothstep(.52,.92,h.normal.y+.55*(strata(p*13.)-.5))*smoothstep(1.2,3.,s);
  col=mix(col,vec3(.40,.50,.70)*(.25+.85*keyed(h.normal))+body*.6*lamps,.80*dust);
  vec3 fire=mix(vec3(.75,.055,.008),vec3(1.7,.62,.10),pow(facing,2.5))*(.55+1.5*hot)*(.85+.3*lattice(vec3(a,v*3.-t,own*9.)));
  col=mix(col,fire+seen*.35,smoothstep(.10,.85,hot));
  return vec4(burnt(col,left),1.);
}
`
const palettes=[
  [[.09,.30,.66],[.72,.76,.84],[.62,.012,.030],[.03,.12,.42]],
  [[.70,.008,.018],[.90,.40,.045],[.46,.004,.020],[.80,.62,.40]],
  [[.40,.010,.16],[.85,.38,.05],[.010,.26,.20],[.66,.03,.05]]]
export const dyesOf=trim=>palettes[trim].flat()
// Laid out from the top to the ground on the long boughs, never two on one. A
// bough remembers its glass, so that its needles leave a niche.
export function hangersOf({roll,count},boughs){
  const rows=[],long=boughs.filter(b=>b.id>=0).sort((a,b)=>a.h-b.h)
  for(let i=0;i<count;i++){
    const q=((i+.5)/count)**1.25,b=long[Math.min(long.length-1,Math.floor(q*long.length))]
    b.ball=roll.range(.84,1.02)
    rows.push([[b.h,b.a,b.id,b.ball],[roll.range(.112,.168)*(1-.38*b.h),roll.next(),roll.int(0,4),roll.pick([0,0,1,1,2,3])]])
  }
  return rows
}
export function glassware(group,{base,H,detail,hangers:rows,dyes}){
  surface(group,{name:'Baubles',columns:detail.pick(18,12,8),rows:detail.pick(18,13,10),closed:true,...base,uniforms:{...base.uniforms,dyes:{value:dyes}},
    copies:copiesOf(rows.length,i=>rows[i]),shape:H+drop,paint:H+glass})
}
