import {AdditiveBlending,BoxGeometry} from 'three'
import {bodies,copiesOf,mark,motes,surface} from '../../../core/formKit/index.js'
import {common,gl,lamp,TONES,wonder} from '../kit.js'

// A block of air shows another place. It is cut into slices that slip, each
// with its own clock, until the picture hangs, breaks into cubes and runs
// backwards. It goes out like an old screen: to a line, to a dot.
const OPEN=1.1,HANG=4.75,CRASH=5.05,BACK=6.65,WHOLE=7.9,OUT=8.35,END=9.0,SIDE=2.9,HIGH=2.15,CUTS=9
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(11,17),beats:roll.range(5,9),sun:roll.range(-.16,.16)}))

const clockwork=gl`
uniform float beats,sun,sight;
vec3 dice3(float a,float b){return cellular3(vec3(a*1.37+.31,b*3.11+.17,7.3));}
// The film hangs at the crash; every slice also steps by itself.
float reel(float t){return t<${HANG}?t:t<${CRASH}?${HANG}:t;}
float fault(float t){return .10+.55*smoothstep(${OPEN+.6},${HANG},t)+.35*smoothstep(${HANG-.6},${HANG},t);}
// Opening: a line, then wide, with a spring. Closing: flat, then nothing.
vec2 frame(float t){
  float tall=smoothstep(.25,.75,t),u=clamp((t-${OPEN})/.42,0.,1.),wide=.012+.988*(1.-pow(1.-u,3.)*cos(u*7.));
  float flat1=1.-.988*smoothstep(${OUT},${OUT+.16},t),shut=1.-smoothstep(${OUT+.18},${OUT+.42},t);
  return vec2(wide*shut,tall*flat1);
}
`
// The other place, seen along a ray from inside the block. It lies far
// behind the faces, so it slides past them as the eye moves.
const other=clockwork+gl`
float cutSun(vec2 q,float t){
  float r=length(q),disc1=smoothstep(.17,.166,r),gap=clamp(.30-2.6*(q.y+.05),0.,.42),f=abs(fract((q.y-t*.012)*30.)-.5),bar=q.y>.07?1.:smoothstep(gap-.04,gap+.04,f+.04);
  return disc1*bar;
}
vec3 beyond(vec3 at,vec3 d,float t){
  // sight sets which way the picture looks: always away from the eye.
  vec2 q=vec2(atan(d.x,-d.z),d.y/max(.25,length(d.xz)))*1.75+vec2(0.,.06);q+=at.xy*vec2(.05,.04);
  float sky=clamp(q.y*1.35+.30,0.,1.);
  vec3 col=mix(mix(body,glow,.15)*.85,deep*.42,smoothstep(.0,.42,sky-.18))*.62;
  col=mix(col,vec3(.012,.008,.035),smoothstep(.30,.85,sky));
  vec2 star=q*26.;vec3 c=cellular3(vec3(floor(star),4.));
  col+=glow*step(.90,c.z)*smoothstep(.22,.0,length(fract(star)-.5+(c.xy-.5)*.6))*smoothstep(.25,.6,sky)*1.4;
  float s=cutSun(q-vec2(sun,.15),t);
  col=mix(col,mix(mix(body,vec3(1.,.30,.20),.55),vec3(1.,.78,.42),smoothstep(.02,.30,q.y))*.95,s);
  col+=mix(body,vec3(1.,.36,.30),.5)*.30*exp(-9.*max(0.,length(q-vec2(sun,.15))-.165));
  // Mountains as black paper with a lit edge.
  float ridge=-.02+.17*lattice(vec3(q.x*3.4,1.,pattern))+.07*lattice(vec3(q.x*11.,2.,pattern)),m=smoothstep(.004,-.004,q.y-ridge);
  col=mix(col,vec3(.014,.008,.040),m)+mix(body,glow,.4)*.8*exp(-abs(q.y-ridge)*190.);
  if(q.y<-.015){
    // A plain of glowing lines that runs towards us.
    float far=.34/(-q.y+.012);vec2 g=vec2(q.x*far*2.2,far*1.6+t*1.9);
    vec2 w=fwidth(g)+.015,line1=smoothstep(w*1.6,w*.2,abs(fract(g)-.5));
    col=mix(vec3(.010,.006,.030),deep*.20,exp(-far*.08))+mix(body,glow,.25)*max(line1.x,line1.y)*.80*exp(-far*.10)+mix(body,vec3(1.,.36,.3),.5)*.35*exp(-far*far*.0009)*smoothstep(12.,30.,far);
  }
  return col;
}
// The faults of the picture: colours apart, coarse grains, rows.
vec3 screen(vec3 p,vec3 d,float id,float t){
  float k=floor(t*beats+id*5.),bad=fault(t);vec3 r=dice3(id*61.,k);
  if(r.z<.20*bad){float grid=9.+floor(r.x*18.);d=normalize(floor(d*grid)/grid+.5/grid);}
  vec3 slip=vec3((r.x-.5)*.55*step(.55,r.y)*bad,0.,0.);
  float apart=(.004+.045*bad*step(.62,r.z));
  vec3 col=vec3(beyond(p+slip+vec3(apart*6.,0.,0.),d+vec3(apart,0.,0.),t).r,beyond(p+slip,d,t).g,beyond(p+slip-vec3(apart*6.,0.,0.),d-vec3(apart,0.,0.),t).b);
  if(r.y>1.-.12*bad)col=(1.-min(col,vec3(1.)))*mix(body,glow,.35)*.55;
  return col*(.86+.14*sin(p.y*230.));
}
`
// One slab: seat is its middle, trait its size and its own number.
const slip=clockwork+gl`
void pose(inout vec3 p,inout vec3 n){
  float t=reel(now()),id=trait.w,bad=fault(t),k=t*beats*(.6+.8*fract(id*7.))+id*9.,f=fract(k),jump=1.-pow(1.-min(1.,f*6.),3.);
  if(now()>${CRASH}&&now()<${WHOLE}){p=vec3(0.);return;}
  if(now()>${WHOLE})bad=.05;
  vec3 a=dice3(id*47.,floor(k)-1.),b=dice3(id*47.,floor(k));
  vec3 off=mix((a-.5)*step(.52,a.z),(b-.5)*step(.52,b.z),jump);
  vec2 open1=frame(now());
  p*=trait.xyz;p+=seat.xyz;
  p.x+=off.x*1.55*bad*force;p.z+=off.y*.75*bad*force;
  p*=vec3(open1.x,open1.y,open1.x)*size;
  p.y+=${HIGH}*size;
}
`
const pane=TONES+other+gl`
vec4 paint(Hit h){
  float t=reel(now()),id=h.trait.w;vec2 open1=frame(now());
  vec3 local=(h.pos-vec3(0.,${HIGH}*size,0.))/size;
  vec3 col=screen(local,-h.view,id,t);
  // Lit edges: how far to the nearest edge, in metres.
  vec3 e=(.5-abs(h.rest))*h.trait.xyz*vec3(open1.x,open1.y,open1.x);float a1=min(e.x,min(e.y,e.z)),a3=max(e.x,max(e.y,e.z)),a2=e.x+e.y+e.z-a1-a3,w=fwidth(a2);
  float edge=smoothstep(.004+w*1.1,.001,a2);
  vec3 tone=fract(id*13.)<.33?vec3(1.,.15,.45):fract(id*13.)<.66?vec3(.1,.95,1.):glow;
  col+=mix(tone,glow,.15)*edge*(.22+.75*fault(t));
  float thin=1.-smoothstep(.02,.5,min(open1.x,open1.y));
  col=mix(col,glow*1.5,thin);
  float hang=step(${HANG},now())*step(now(),${CRASH});
  col=mix(col,(1.-min(col,vec3(1.)))*mix(glow,body,.3)*.80,hang*step(.45,fract(now()*13.)));
  return vec4(col*(.85+.15*force),1.);
}
`
// The cubes it breaks into: thrown in steps, held, and drawn back.
const fling=clockwork+gl`
float flown(float t){
  float out1=max(0.,t-${CRASH});
  if(t<${BACK})return 1.-exp(-3.1*out1);
  float b=clamp((t-${BACK})/${WHOLE-BACK},0.,1.);return (1.-exp(-3.1*${BACK-CRASH}))*(1.-b*b*b);
}
void pose(inout vec3 p,inout vec3 n){
  float t=now();if(t<${CRASH}||t>${WHOLE}){p=vec3(0.);return;}
  float id=trait.w;
  // Time runs in steps, and each cube keeps to the axes: right, up, on.
  float step1=mix(24.,13.,fract(id*5.)),tq=(floor(t*step1+id*3.)+smoothstep(0.,.55,fract(t*step1+id*3.)))/step1,g=flown(tq);
  vec3 c=seat.xyz,to=normalize(c+vec3(1e-3,.02,0.))*(1.5+3.4*trait.x)*force+(trait.xyz-.5)*vec3(1.6,1.3,1.6);
  vec3 order1=vec3(clamp(g*1.9-.0,0.,1.),clamp(g*1.9-.45,0.,1.),clamp(g*1.9-.9,0.,1.));
  if(trait.y<.33)order1=order1.yzx;else if(trait.y<.66)order1=order1.zxy;
  vec3 at=c+to*order1;
  at.y-=.55*g*g*trait.z;at.y=max(at.y,-${HIGH}+.12);
  float cube=${SIDE/CUTS}*mix(1.,.35+.75*trait.z*trait.z,smoothstep(0.,.35,g))*(1.-.92*step(.93,fract(id*31.+floor(t*9.)*.37))*step(.05,g));
  p=(at+p*cube)*size;p.y+=${HIGH}*size;
}
`
const chip=TONES+other+gl`
vec4 paint(Hit h){
  float t=now(),id=h.trait.w,back=step(${BACK},t);
  vec3 local=(h.pos-vec3(0.,${HIGH}*size,0.))/size,col=screen(local*.35,-h.view,id,back>.5?${BACK}*2.-t:t);
  vec3 e=.5-abs(h.rest);float a1=min(e.x,min(e.y,e.z)),a3=max(e.x,max(e.y,e.z)),a2=e.x+e.y+e.z-a1-a3,w=fwidth(a2),edge=smoothstep(.022+w*1.1,.008,a2);
  vec3 tone=fract(id*13.)<.33?vec3(1.,.15,.45):fract(id*13.)<.66?vec3(.1,.95,1.):glow;
  float hot=exp(-2.4*(t-${CRASH}))+.8*back*smoothstep(${BACK},${WHOLE},t);
  col=col*(1.+.6*hot)*(.72+.28*keyed(h.normal))+mix(tone,glow,.10+.5*hot)*edge*(.42+1.5*hot);
  // Some are only an outline, some are missing their colour.
  if(fract(id*17.)<.16&&edge<.35)discard;
  if(fract(id*23.)<.14)col=vec3(dot(col,vec3(.3,.6,.1)))*glow;
  return vec4(col,1.);
}
`
// Bars of bad signal that cross the view, brightest at the crash.
const tornLine=clockwork+gl`
vec3 surface(vec2 u){
  float t=now(),k=floor(t*(9.+9.*trait.x)+trait.w*9.);vec3 r=dice3(trait.w*91.,k);
  float near=exp(-pow((t-${CRASH})/.32,2.))+.55*exp(-pow((t-${WHOLE})/.16,2.)),on=step(1.-(.13*fault(t)*step(${OPEN},t)*step(t,${CRASH})+.85*near),r.z);
  vec3 toEye=normalize(eyePoint()-vec3(0.,${HIGH},0.)),x=normalize(cross(vec3(0.,1.,0.),toEye));
  float len=mix(1.,4.6,r.y*r.y)*(.6+.9*near)*on,high=mix(.012,.075,pow(trait.y,3.))*on;
  return (x*((r.x-.5)*(1.6+4.6*near)+(u.x-.5)*len)+vec3(0.,${HIGH}+(trait.z-.5)*(3.1+1.6*near)+(u.y-.5)*high,0.)+toEye*(1.7+.5*trait.x))*size;
}
`
const lineLight=TONES+gl`
vec4 paint(Hit h){
  float id=h.trait.w,block=step(.30,lattice(vec3(floor(h.uv.x*46.),id*30.,floor(now()*20.)))),ends=smoothstep(0.,.03,h.uv.x)*smoothstep(1.,.97,h.uv.x);
  vec3 tone=fract(id*13.)<.33?vec3(1.,.15,.45):fract(id*13.)<.66?vec3(.1,.95,1.):glow;
  return vec4(tone*1.15,.62*block*ends);
}
`
const dust=clockwork+gl`
vec4 mote(float l){
  float t=l*cycle,b,s,q=floor(t*(10.+8.*trait.y))/(10.+8.*trait.y);
  if(trait.w<.5){
    // Before it opens and while it stands: squares climb out of the ground.
    float at=seat.w;s=q-at;b=(t-at)/(1.+trait.x);if(b<0.||b>1.)return vec4(0.);
    vec3 p=vec3(seat.x,.05+floor(s*(5.+6.*trait.x))*.13,seat.z)*size;
    return vec4(p,(.010+.022*trait.z*trait.z)*step(.25,fract(b*7.+trait.y))*(1.-b*b));
  }
  s=max(0.,q-${CRASH});b=(t-${CRASH})/(.8+1.1*trait.x);if(b<0.||b>1.)return vec4(0.);
  vec3 d=seat.xyz,big=abs(d);d=big.x>big.y&&big.x>big.z?vec3(d.x,d.yz*.12):big.y>big.z?vec3(d.x*.12,d.y,d.z*.12):vec3(d.xy*.12,d.z);
  vec3 p=vec3(0.,${HIGH},0.)*size+seat.xyz*.8+d*(6.5*(1.-exp(-2.3*s)))*force;p.y=max(p.y,.04);
  return vec4(p,(.012+.030*trait.z*trait.z)*(1.-b));
}
`
const square=TONES+gl`
vec4 speck(vec2 f,float speed){
  float d=max(abs(f.x),abs(f.y));if(d>.8)discard;
  vec3 tone=fract(vTrait.x*13.)<.3?vec3(1.,.15,.45):fract(vTrait.x*13.)<.6?vec3(.1,.95,1.):glow;
  return vec4(tone*1.7,.95);
}
`
const tiles=clockwork+TONES+gl`
vec4 mark(vec2 p,float r,float a){
  float t=now(),s=t-${CRASH},u=t-${WHOLE},cell=.30;vec2 i=floor(p/cell),f=abs(fract(p/cell)-.5);
  // Rings with corners: distance is counted in tiles.
  vec2 k=(i+.5)*cell;float d=max(abs(k.x),abs(k.y));vec3 c=dice3(i.x+.5,i.y*1.7+floor(t*7.));
  float on=smoothstep(.3,1.3,t)*(1.-smoothstep(${OUT},${OUT+.5},t)),base1=on*step(d,1.95)*(.10+.75*step(.80,c.x))*(1.-.35*d/1.95);
  float wrong=on*step(d,1.7+2.7*fault(t))*step(.955,c.y)*.9;
  float wave=s>0.?step(abs(d-floor(s*18.)/18.*5.2),.32)*exp(-1.35*s)*step(.22,c.z)*(1.-step(${BACK},t)):0.;
  float back=t>${BACK}&&t<${WHOLE}?step(abs(d-5.*(1.-(t-${BACK})/${WHOLE-BACK})),.24)*.8*step(.3,c.z):0.;
  float inner=smoothstep(.49,.42,max(f.x,f.y)),line1=smoothstep(.40,.46,max(f.x,f.y))*inner;
  vec3 tone=c.y<.33?vec3(1.,.15,.45):c.y<.66?vec3(.1,.95,1.):glow;
  float light=(base1*.55+wrong+wave+back)*(.45*inner+.9*line1);
  return vec4(mix(mix(deep,body,.6),tone,clamp(wrong+wave*.6+back,0.,1.))*(.8+1.2*(wave+back)),min(1.,light));
}
`
// 10. A block of air with a bad picture.
export default (group,recipe)=>{
  const own=plan(recipe.seed),{roll,layout}=own
  const w=wonder(group,recipe,own,{spots:[[0,HIGH,0],[0,.04,0]],uniforms:{beats:{value:own.beats},sun:{value:own.sun}}}),{H,M,G,s,detail,uniforms,crowd}=w,base={uniforms,detail}
  // Slices lie flat, stand upright, or are cut both ways.
  const cuts=Array.from({length:own.count},()=>roll.range(.4,1.6)),sum=cuts.reduce((a,b)=>a+b),pieces=[]
  let low=-SIDE/2
  for(const [i,c] of cuts.entries()){
    const h=c/sum*SIDE,mid=low+h/2,parts=layout===2?1+roll.int(1,2):1+(i%3===1?1:0)
    low+=h
    let from=-SIDE/2
    for(let k=0;k<parts;k++){
      const l=k===parts-1?SIDE/2-from:SIDE/parts*roll.range(.6,1.2),x=from+l/2
      from+=l
      pieces.push([layout===1?[mid,x,0,0]:[x,mid,0,0],layout===1?[h*.995,l*.995,SIDE,roll.next()]:[l*.995,h*.995,SIDE,roll.next()]])
    }
  }
  const cube=()=>new BoxGeometry(1,1,1),cells=[]
  // Only the shell of the block: nobody sees the cubes inside before they fly.
  const n=detail.pick(CUTS,CUTS,6)
  for(let x=0;x<n;x++)for(let y=0;y<n;y++)for(let z=0;z<n;z++)if([x,y,z].some(v=>v===0||v===n-1)||roll.chance(.3))cells.push([x,y,z].map(v=>((v+.5)/n-.5)*SIDE))
  mark(group,{name:'Wrong tiles',radius:6.4,...base,paint:G+tiles,order:1})
  bodies(group,{name:'Slices',geometry:cube(),...base,copies:copiesOf(pieces.length,i=>pieces[i]),pose:H+slip,paint:H+pane})
  bodies(group,{name:'Cubes',geometry:cube(),...base,copies:copiesOf(cells.length,i=>[[...cells[i],0],[roll.next(),roll.next(),roll.next(),roll.next()]]),pose:H+fling,paint:H+chip})
  surface(group,{name:'Bad signal',columns:1,rows:1,...base,copies:copiesOf(detail.pick(34,24,12),()=>[[0,0,0,0],[roll.next(),roll.next(),roll.next(),roll.next()]]),shape:H+tornLine,paint:H+lineLight,transparent:true,blending:AdditiveBlending,order:6})
  motes(group,{name:'Pixels',...base,mote:M+dust,speck:square,stretch:0,copies:copiesOf(crowd(900,90),i=>i%2
    ?[[roll.range(-1,1),roll.range(-1,1),roll.range(-1,1),0],[roll.next(),roll.next(),roll.next(),1]]
    :[[roll.range(-2.1,2.1),0,roll.range(-2.1,2.1),roll.range(0,HANG)],[roll.next(),roll.next(),roll.next(),0]])})
  w.lights([{kind:'flash',spot:0,at:s(CRASH),span:.4,radius:4.4,power:.8},{kind:'glow',spot:0,at:s(WHOLE),span:.3,radius:3,power:.7},{kind:'flash',spot:0,at:s(OUT+.42),span:.45,radius:1.6,power:.8}])
  return lamp(w,[{at:OPEN,rise:.2,hold:3.4,fall:.2,power:9,place:[0,HIGH,1.8]},{at:CRASH,rise:.03,hold:.1,fall:1,power:34,place:[0,HIGH,.6]},{at:BACK+.4,rise:.8,hold:.4,fall:.3,power:14,place:[0,HIGH,1.6]},{at:OUT+.40,rise:.04,fall:.4,power:14,place:[0,HIGH,.5]}])
}
