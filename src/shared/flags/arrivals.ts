import {gl} from '../showKit.js'
import {fieldsOf,groundOf} from './formation.js'
import {CELLS} from './maps.data.js'

// Four ways for a flag to be there on one blow, for a show that follows music.
//   3 strikes: its colours shoot in one after another, a sign bursts last
//   4 shell: it is thrown out of one point and swings into its place
//   5 slam: its sparks rush in from all around, past the reader, and hit
//   6 unfurl: a burning scroll runs from the staff and cracks at its end
// Seconds from the first spark to the blow. All of them are at home by then.
export const HIT=.6
const RUN=.17,FIRST=.42

// What every colour of a flag does in a row of strikes. A field that runs along
// the flag shoots in from the staff, one that stands shoots up from below, a
// sign opens out of its own middle on the last blow.
const [NX,NY]=CELLS,known=new Map()
function plansOf(code){
  if(known.has(code))return known.get(code)
  const {field,list}=fieldsOf(groundOf(code)),plans=list.map(({own})=>{
    let left=NX,right=0,low=NY,high=0,x=0,y=0
    for(const at of own){const u=at%NX,v=Math.floor(at/NX);left=Math.min(left,u);right=Math.max(right,u);low=Math.min(low,v);high=Math.max(high,v);x+=u;y+=v}
    const wide=(right-left+1)/NX,tall=(high-low+1)/NY,share=own.length/(NX*NY),middle=[(x/own.length+.5)/NX,(y/own.length+.5)/NY]
    const edge=left<1||right>NX-2||low<1||high>NY-2,part=!edge?'sign':wide>.9&&tall>.9&&share<.4?'cross':wide>.9&&tall<.62?'row':tall>.9&&wide<.62?'column':'ground'
    const result={part,middle,share}
    return result as typeof result & {end?:number}
  })
  // One after another: grounds, stripes, crosses. Without a sign the last stripe is the blow.
  const rows=plans.filter(p=>p.part==='row').sort((a,b)=>b.middle[1]-a.middle[1]),columns=plans.filter(p=>p.part==='column').sort((a,b)=>a.middle[0]-b.middle[0])
  const signs=plans.some(p=>p.part==='sign'&&p.share>.004),turns=[plans.filter(p=>p.part==='ground'),...rows.map(p=>[p]),...columns.map(p=>[p]),...plans.filter(p=>p.part==='cross').sort((a,b)=>b.share-a.share).map(p=>[p])].filter(t=>t.length)
  const last=signs?-.12:0
  turns.forEach((turn,i)=>turn.forEach(p=>{p.end=HIT+(turns.length>1?last-(FIRST+last)*(1-i/(turns.length-1)):last)}))
  const made={field,plans}
  known.set(code,made)
  return made
}
// How a spark of the ground arrives in a row of strikes: [the second at which it
// is at home + 2 x its way, the middle of its sign]. Ways: 0 along, 1 up, 2 out of a middle.
export function strikeOf(code,u,v){
  const {field,plans}=plansOf(code),x=Math.min(NX-1,Math.max(0,Math.floor(u*NX))),y=Math.min(NY-1,Math.max(0,Math.floor(v*NY))),at=y*NX+x,p=plans[field[at]]
  if(!p)return [HIT-RUN*(1-u),0]
  if(p.part==='sign')return [4+HIT-.05,Math.floor(p.middle[0]*63)+Math.min(.99,p.middle[1])]
  let up=p.part==='column'
  if(p.part==='cross'){
    // An arm goes where it is longer.
    const run=step=>{let n=0;for(const s of [-step,step])for(let i=at+s,k=0;k<40&&i>=0&&i<field.length&&field[i]===field[at];i+=s,k++)n++;return n}
    up=run(NX)>run(1)
  }
  return [(up?2:0)+Math.max(.01,p.end-RUN*(1-(up?v:u))),0]
}

// The way of a spark, for one of the four. Only its own way stands in the
// shader: a card needs long to prepare all of them. No nested choices here:
// the compiler of Windows gives up on them without a word.
const STAR='if(k>.5&&k<1.5)'
const ways={
  3:{at:gl`(k<.5?mod(own.x,2.):${HIT}-${RUN}*(1.-u))`,
    off:gl`(at-${RUN}*mix(clamp(seat.x,0.,1.),clamp(seat.y,0.,1.)*step(own.x,3.9),step(1.9,own.x)*step(k,.5)))`,
    light:gl`mix(1.,.20+.45*trait.x*trait.x,step(s,arriveAt()))`,
    form:gl`
  float way1=k<.5?floor(own.x*.5):0.;
  vec2 mid=vec2(floor(trait.w)/63.,fract(trait.w));
  vec3 badge=home-(right*(seat.x-mid.x)*cloth.x+up*(seat.y-mid.y)*big)*(1.-sprung(q*1.15))+front*big*.22*exp(-8.*q)*min(1.,q*25.)*(.4+trait.y)+d*big*.05*exp(-9.*q)*min(1.,q*30.);
  // It flies in line with all others of its colour, and each one stops at its
  // own place: what is not at home yet is the head of the jet, a torn tongue.
  float far=way1>.5?clamp(seat.y,0.,1.):u,over=way1>.5?seat.x:seat.y,left=max(0.,at-s)/${RUN},air=smoothstep(0.,.3,left);
  float back=min(far+.04,left+(.13*(.5+.5*sin(over*19.+pattern))+.16*trait.z*trait.z)*air);
  vec3 axis=way1>.5?up*big:right*cloth.x,side1=way1>.5?right*cloth.x*.10:up*big*.09;
  vec3 loose=side1*sin(back*9.+trait.y*6.2832)*(.3+trait.x)+front*big*.16*(trait.z-.5);
  p=way1>1.5?badge:home-axis*back+loose*air+axis*(.04+.06*far)*exp(-11.*q)*sin(29.*q)*(.5+trait.x)+d*big*.13*trait.y*exp(-8.*q)*min(1.,q*28.);
`},
  4:{at:gl`(${HIT+.16}+.12*trait.y)`,off:gl`(${HIT})`,light:gl`(1.)`,
    form:gl`
  // Everything leaves one point at once. A few are thrown far and come late.
  float g=max(0.,s-${HIT})*(.82+.40*trait.y),wide1=step(.84,trait.x);
  vec3 core=mix(heart,middle(right,up,front),.9);
  p=mix(core,home,sprung(g))+front*big*.95*(trait.z-.30)*g*8.*exp(-8.5*g)+d*big*(.10+1.5*wide1)*g*7.*exp(-7.*g);
`},
  5:{at:gl`(${HIT-.03}+.05*trait.y)`,off:gl`(.02+.14*trait.z)`,light:gl`(1.)`,
    form:gl`
  // Slow at first, then ever faster, and every one of them hits at once.
  float from=.02+.14*trait.z,left=1.-pow(clamp((s-from)/(at-from),0.,1.),2.7),a=turn*left*.8,c=cos(a),n=sin(a);
  vec3 off=(d*(.9+.9*trait.y)+front*(.7+1.1*trait.x))*big*left;
  float x=dot(off,right),y=dot(off,up),r=max(0.,s-${HIT}-.13*length((seat.xy-.5)*vec2(1.5,1.)));
  p=home+right*(x*c-y*n)+up*(x*n+y*c)+front*dot(off,front)-front*big*.13*exp(-8.*r)*sin(23.*r)+d*big*.07*exp(-9.*q)*min(1.,q*30.)*trait.y;
`},
  6:{at:gl`(.10+${HIT-.10}*pow(u,.62))`,off:gl`(.06)`,
    light:gl`(s<arriveAt()?.12+.42*pow(.5+.5*sin(clamp(seat.x,0.,1.)*cloth.x/(cloth.y*.09)+s*9.),3.):1.)`,
    form:gl`
  // The scroll: what it has passed is cloth, the rest is wound up in it.
  float f=pow(clamp((s-.10)/${HIT-.10},0.,1.),1.613),past=f-u,rolled=big*(.05+.10*sqrt(max(0.,1.-f)));
  float a=min(max(0.,-past)*cloth.x/rolled,40.),r=rolled*(1.-.5*smoothstep(0.,20.,a));
  vec3 row=vec3(0.,pole.y,0.)+right*(pole.x+min(u,f)*cloth.x)+up*(seat.y-.5)*big+front*pole.z;
  vec3 wound=row+right*r*sin(a)+front*(rolled-r*cos(a))+d*big*.02;
  // At the end it cracks like a whip, and the crack runs back to the staff.
  float r1=max(0.,s-${HIT}-.20*(1.-u));
  vec3 open1=mix(row,home,smoothstep(0.,.22,past+max(0.,s-${HIT})*3.))+(right*.10+front*.16*sin(u*9.))*big*u*exp(-7.*r1)*sin(25.*r1)+d*big*.10*trait.y*exp(-9.*q)*min(1.,q*30.);
  p=past<0.?wound:open1;
`}
}
export const arrivals=way=>{const {at,off,light,form}=ways[way];return gl`
// The second after when.x at which this spark is at home.
float arriveAt(){
  float k=kindOf(),u=clamp(seat.x,0.,1.);
  return k>.5&&k<1.5?${HIT-.04}+.20*own.x:${at};
}
// The second from which it is seen on its way.
float setOff(){
  float k=kindOf(),at=arriveAt();
  return k>.5&&k<1.5?at-.26:${off};
}
// The flag in the beat of a bar: three blows at 0, 3 and 6 eighths. Each one is a
// front of light that runs from the staff to the free end. beat: seconds of a
// bar (nought is still), the second a bar begins, how hard it hits.
uniform vec3 beat;
float struck(float s){return s<.05?0.:exp(-9.*mod(s,beat.x))*(1.-exp(-70.*mod(s,beat.x)));}
float pulseAt(float u,float t){
  if(beat.x<.01||t>when.z)return 0.;
  float s=t-beat.y-.11*clamp(u,0.,1.);
  return beat.z*(struck(s)+struck(s-.375*beat.x)+struck(s-.75*beat.x));
}
vec2 sewn(){return vec2(0.,setOff());}
// Nought while it flies in, one when it is at home and begins to burn there.
float settled(float t){return smoothstep(-.02,.13,t-when.x-arriveAt());}
// What a spark flares up with where it hits.
float landed(float t){float q=t-when.x-arriveAt();return q<0.?0.:1.9*exp(-q*11.);}
// Where many fly close together each of them burns low, or the head of a jet
// is a white wall. A star is not seen before it sets off.
float flying(float t){
  float k=kindOf(),s=t-when.x;
  return k>.5&&k<1.5?smoothstep(0.,.07,s-setOff()):${light};
}
// Out, past its place, and back: at rest after half a second.
float sprung(float s){return 1.-exp(-9.5*s)*(cos(15.*s)+.63*sin(15.*s));}
vec3 formAt(float t,vec3 home){
  float s=max(0.,t-when.x),k=kindOf(),u=clamp(seat.x,0.,1.),big=cloth.y,at=arriveAt(),q=max(0.,s-at);
  vec3 right,up,front,p=home;frame(right,up,front);
  vec3 d=ballAt(fract(trait.x*17.3+trait.y*3.7)*6.2832,trait.z*2.-1.);
  ${STAR}{
    // A star comes out of the dark before the flag and is driven into it.
    float e=clamp(1.-(at-s)/.26,0.,1.);e*=e*e;
    p=home+(front*1.5+right*d.x*.6+up*d.y*.6)*big*(1.-e)-front*big*.06*exp(-9.*q)*sin(26.*q);
  }else if(k<2.5||k>3.5){${form}  }
  return p;
}
`}
