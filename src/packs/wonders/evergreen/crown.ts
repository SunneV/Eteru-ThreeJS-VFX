import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {cells,needleSheet,SIDE} from './needleSheet.js'
import {inked,lengthOf,REACH,tree,WHEN} from './tree.js'

// The crown is painted like the trees of the grove: brush marks of needles on
// bent cards in layers. Dark tufts fill it, twigs hang from every bough over
// the one below, fronds lie on it and light sprays lift their tips. Snow, some
// real needles and the cones are cards of the same draw.
const role={core:0,drape:1,frond:2,spray:3,snow:4,needle:5,cone:6}

// seat: height and angle of the bough, place along it, length of the card. A
// height below zero is the shoot at the top of the stem, which rides up with
// it. trait: number of the bough, role + own number, angle to the bough (tuft:
// which plane, drape: metres aside), half width + how near the glass hangs.
const card=tree+gl`
vec3 surface(vec2 u){
  float t=now(),k=u.x*2.-1.,v=u.y,kind=floor(trait.y),own=fract(trait.y),id=trait.x;
  float s=seat.x<0.?t-${WHEN.grow+.12}:t-bornAt(seat.x,id)-.32*seat.z-.12*own-(kind==1.?.10:kind==3.?.16:0.);
  if(kind>${role.cone-.5})s=(t-${WHEN.grow+2.9}-own)*1.2;
  if(s<=0.)return vec3(0.,-9.,0.);
  float grown=sprung(s*1.1),half1=fract(trait.w)*(.30+.70*min(1.,grown)),l=seat.w*grown;
  // The blow of the star runs through the tips a little later than the wood.
  float hit=t-${WHEN.star}-(1.-max(0.,seat.x))*.42-.10-.14*v,shaken=hit>0.?exp(-2.3*hit)*sin(8.6*hit):0.;
  vec2 air=windOf(t-.40-.35*own-.30*v);
  if(seat.x<0.){
    float y=tipOf(t)-.05-.42*seat.z;
    vec3 out2=vec3(cos(seat.y),0.,sin(seat.y)),go1=normalize(vec3(0.,1.,0.)+out2*trait.z),flat2=vec3(-out2.z,0.,out2.x);
    return (stemAt(y,t)+vec3(0.,y,0.)+go1*l*v+out2*l*(.14*v*v+.05*sin(live(t)*3.+own*30.-v*2.)*v+.12*shaken*v)+flat2*k*half1-out2*.22*k*k*half1)*size;
  }
  vec3 c=boughAt(seat.x,seat.y,id,seat.z,t),go=normalize(boughAt(seat.x,seat.y,id,seat.z+.05,t)-boughAt(seat.x,seat.y,id,seat.z-.05,t)+1e-6);
  vec3 flat1=normalize(cross(go,vec3(0.,1.,0.))+vec3(1e-5)),up=cross(flat1,go),out1=normalize(vec3(go.x,0.,go.z)+1e-5);
  if(kind<.5){
    // A tuft: one plane faces outwards, one lies in the bough.
    vec3 face=trait.z<.5?normalize(out1+up*.25):trait.z<1.5?normalize(up+out1*.35):flat1,x=normalize(cross(abs(face.y)>.9?go:vec3(0.,1.,0.),face)),y=cross(face,x);
    vec2 q=spun((own-.5)*1.1+.05*sin(live(t)*1.9+own*40.))*vec2(k,v*2.-1.)*half1;
    return (c-vec3(0.,.10*half1,0.)+x*q.x+y*q.y+vec3(air.x,0.,air.y)*.05*(v-.3))*size;
  }
  if(kind<1.5){
    // Folded along the bough at first, then it falls and swings out.
    float fall=sprung((s-.25)*.9),long1=l*(1.+.15*(own-.5));
    vec3 way1=normalize(out1+flat1*trait.z*2.2),aside=normalize(cross(vec3(0.,1.,0.),way1));
    vec3 p=c+flat1*trait.z+way1*long1*(mix(.95,.50,fall)*v-.20*fall*v*v)-vec3(0.,1.,0.)*long1*fall*(.22*v+.62*v*v);
    p+=(vec3(air.x,0.,air.y)*.16+way1*(.05*sin(live(t)*2.3+own*37.-v*1.8)*wild+.22*shaken))*long1*v*v;
    return (p+aside*k*half1-way1*.30*k*k*half1)*size;
  }
  if(kind>3.5&&kind<4.5){
    // Snow rests on the bough: a low cushion with a round back.
    float lies=smoothstep(${WHEN.grow+2.6},${WHEN.hang+2.6},t-1.2*own),b=v*2.-1.,back=sqrt(max(0.,(1.-k*k)*(1.-b*b*b*b)));
    return (c+go*seat.w*(v-.5)+flat1*(k*half1+trait.z)+up*(.040+fract(trait.w)*(.40*back-.30*(k*k+b*b))*lies))*size;
  }
  if(kind>${role.cone-.5}){
    // A cone hangs on its scales and turns with the wind.
    vec3 down=normalize(vec3(air.x*.25,-1.,air.y*.25)+out1*.18*shaken),x=normalize(cross(down,out1)),z=cross(x,down);
    float r=fract(trait.w)*sin(3.1416*pow(clamp(v*.94+.05,0.,1.),.62))*grown;
    return (c+down*(.03+l*v)+(x*k+z*sqrt(max(0.,1.-k*k)))*r)*size;
  }
  float light1=step(2.5,kind),angle=trait.z*(.35+.65*grown),tilt=(own-.5)*mix(1.0,1.2,light1);
  vec3 dir=normalize(go*cos(angle)+flat1*sin(angle)+up*(mix(-.02,.13,light1)+.05*sin(live(t)*2.7+own*40.-v*2.)*wild+.05*dot(air,vec2(1.))+.16*shaken*v)),across=normalize(cross(dir,up)+1e-6),high=cross(across,dir);
  // It bends under its needles, a light spray lifts its tip again.
  vec3 p=c+dir*l*v-vec3(0.,1.,0.)*l*mix(.34*v*v-.08*v*v*v,.16*v-.20*v*v*v,light1)+up*mix(.015,.05,light1);
  return (p+(across*cos(tilt)+high*sin(tilt))*k*half1-high*.24*k*k*half1)*size;
}
`
const box=name=>gl`vec4(${cells[name][0]},${cells[name][1]},${cells[name][2]},${cells[name][3]})`
const needles=inked(tree)+gl`
uniform sampler2D sheet;
float frostOf(float t){return smoothstep(${WHEN.grow+2.6},${WHEN.hang+2.8},t);}
vec3 snowOf(vec3 p,float key,float heart,float t){
  float grain=cellular(floor(p*95.)),glint=smoothstep(.975,1.,grain)*pow(.5+.5*sin(live(t)*2.6+grain*900.),4.);
  return mix(vec3(.040,.090,.235),mix(vec3(.15,.22,.41),vec3(.52,.61,.78),key),heart)+vec3(.9,1.,1.2)*glint*(.25+key);
}
vec4 paint(Hit h){
  float t=now(),k=h.uv.x*2.-1.,v=h.uv.y,id=h.trait.x,kind=floor(h.trait.y),own=fract(h.trait.y),shoot=step(h.seat.x,0.),high1=max(0.,h.seat.x),coarse=0.;
  vec4 tex=vec4(0.);vec2 at=vec2(0.),climb=vec2(0.);
  if(kind<3.5){
    // The sheet first: most of a card is air, and air needs no light.
    vec4 cell=kind<.5?${box('clump')}:kind<1.5?${box('drape')}:kind<2.5?${box('frond')}:${box('spray')};
    at=cell.xy+(.004+.992*vec2(own>.5?h.uv.x:1.-h.uv.x,v))*cell.zw;
    vec2 gx=dFdx(at);climb=dFdy(at);
    tex=texture2D(sheet,at);
    coarse=max(0.,.5*log2(max(dot(gx,gx),dot(climb,climb))*${SIDE*SIDE}));
    if(tex.a*(1.+.34*coarse)<.46&&(tex.b<.12||kind<.5||t<${WHEN.grow+2.6}))discard;
  }
  vec3 p=h.pos/size;
  vec2 away=vec2(cos(h.seat.y),sin(h.seat.y));
  float long1=lengthOf(high1,id),outer=mix(clamp(length(p.xz)/long1,0.,1.15),.9,shoot),grain=strata(p*3.1+pattern),paper=lattice(p*24.);
  float s=shoot>.5?(t-${WHEN.grow+2.6})*1.5:t-bornAt(high1,id)-.32*h.seat.z,young=exp(-2.4*max(0.,s-.25)),frost=frostOf(t),dice1=own;
  // Every bough is one round body of paint: its light does not follow the
  // single card, only leans on it.
  float over=clamp(dot(p.xz,vec2(-away.y,away.x))/(.10+.26*long1),-1.,1.),rise=kind<.5?-.10:kind<1.5?mix(.40,-.25,v):kind<2.5?.62:.90;
  vec3 N=normalize(vec3(away.x,0.,away.y)*(.25+.45*outer)+vec3(-away.y,0.,away.x)*over*.60+vec3(0.,rise,0.)+h.normal*.32);
  float key=keyed(N),lit=dot(N,KEY),lamps=lampsOn(p,t),star=starOn(p,t)*(.35+.65*max(0.,N.y)),snow=0.,tips=0.,heart=0.,cover=1.;
  vec3 col;
  if(kind>${role.cone-.5}){
    // Scales in windings, each with a dark hollow above and a pale lip.
    vec2 q=vec2(k*2.6*(1.+.2*k*k)+floor(v*9.)*.5,v*9.);vec2 f=fract(q);
    float lip=smoothstep(.62,.95,1.-f.y+.35*(1.-4.*(f.x-.5)*(f.x-.5))-.35),hollow=smoothstep(.0,.45,f.y+.5*abs(f.x-.5));
    col=mix(vec3(.018,.009,.006),vec3(.19,.088,.036),hollow*(.25+.75*keyed(h.normal)))+vec3(.24,.14,.07)*lip*keyed(h.normal);
    col=mix(col,snowOf(p,key,.7,t),frost*smoothstep(.22,.08,v+.10*grain));
    cover=step(v,.985);
  }else if(kind>3.5&&kind<4.5){
    // A cushion of snow with a ragged edge.
    float b=v*2.-1.,edge=1.-sqrt(k*k+pow(abs(b),3.))-.42*(lattice(vec3(k*2.2,b*3.4,own*90.))-.25)-.9*(1.-smoothstep(${WHEN.grow+2.6},${WHEN.hang+2.6},t-1.2*own));
    cover=step(.02,edge);snow=1.;
    // Round by its own height: the light side looks up, the rim turns blue.
    float body1=keyed(normalize(N+vec3(0.,.8,0.)+.7*(vec3(lattice(p*8.),lattice(p*8.+7.),lattice(p*8.+13.))-.5)));
    col=snowOf(p,body1,smoothstep(-.05,.46,edge+.30*(paper-.5)+.25*dot(h.normal,h.view)-.2),t);
  }else{
    float shade1;
    // Small marks melt into each other far away: a lower bar keeps the crown.
    cover=tex.a*(1.+.34*coarse);
    float dab=tex.r/max(tex.a,.05);tips=tex.g/max(tex.a,.05);
    if(kind>4.5){
      // Needles as such, for an eye that comes close.
      float far=abs(k),n=v*24.-far*2.6,i=floor(n),f=abs(fract(n)-.5),wide=fwidth(n),dice2=cellular(vec3(i,step(0.,k)*3.+1.,own*91.)),reach=(.62+.38*dice2)*(.30+.70*(1.-pow(v,5.)));
      float slim=.36*(1.-.80*pow(min(1.,far/reach),2.));
      cover=max(smoothstep(slim+wide*.5,slim-wide*.5,mix(f,.18,smoothstep(.55,1.3,wide)))*step(far,reach),step(far,.06));
      tips=far/reach;dab=.56+.26*dice2;
    }
    // Three tones: a cold pool within, the body, tips in the light.
    shade1=kind<.5?-.30:kind<1.5?mix(-.26,.05,v):kind<2.5?-.03:kind<3.5?.13:.02;
    float sunny=lit*.56+.27+shade1+.40*(outer-.70)+.08*shoot;
    sunny-=.30*floor(h.trait.w)/3.*smoothstep(0.,.8,t-hangAt(high1,id));
    float tone=sunny+(dab-.72)*.86+(own-.5)*.16+(paper-.5)*.14+(grain-.5)*.22+.05*(tips-.5);
    vec3 dark=vec3(.016,.070,.066),mid=vec3(.060,.310,.110),bright=vec3(.245,.610,.150);
    col=mix(dark,mid,smoothstep(.06,.52,tone));
    col=mix(col,bright,smoothstep(.56,.92,tone));
    col=mix(col,vec3(.55,.80,.28),.60*smoothstep(.86,1.16,tone)*tips);
    col=mix(col,vec3(.21,.125,.070)*(.5+.9*key),smoothstep(.10,.03,tips)*step(kind,4.5));
    col*=mix(1.,.76,smoothstep(.80,.50,cover)*step(coarse,1.6));
    col=pow(col,vec3(2.2));
    float lee=pow(1.-abs(dot(N,h.view)),2.);
    col+=vec3(.010,.034,.066)*lee*(.35+.65*outer)*(kind>.5&&kind<1.5?.35:1.);
    // Hoarfrost on the outer needles, then snow where a card lies open.
    col=mix(col,vec3(.17,.27,.36)*(.35+.9*key),(kind>.5&&kind<1.5?.35:.70)*frost*smoothstep(.45,1.,tips)*smoothstep(.62,1.05,outer)*smoothstep(.35,.65,grain));
    float open1=kind<.5?0.:kind<1.5?.62:kind<2.5?.74:kind<3.5?.66:0.,bed=open1*frost*smoothstep(.34,.60,lattice(p*vec3(1.5,2.4,1.5)+pattern+id*5.))*smoothstep(.25,.75,outer)*(kind>1.5?smoothstep(.05,.55,h.normal.y):1.)*(1.-.8*shoot);
    float level=1.-bed,pile=tex.b+.16*(paper-.5);
    snow=smoothstep(level,level+.07,pile)*step(.02,bed);
    // A heap is lit where it rises against the sky and blue below.
    vec2 above=at+climb*min(9.,.016/max(1e-4,length(dFdy(p))));
    heart=clamp(.56+4.4*(tex.b-texture2D(sheet,above).b)+.35*(paper-.5),0.,1.)*(.55+.45*smoothstep(level,level+.25,pile));
    col=mix(col,snowOf(p,key,heart,t),snow);
    cover=max(cover,snow);
  }
  if(cover<.46)discard;
  float left=leftOf(p.y,mix(grain,cellular(floor(p*34.)),.55)+.5*(own-.5),t);
  if(left<0.)discard;
  col*=1.-.42*hushOf(t);
  vec3 amber=vec3(1.,.60,.24);
  col+=(col*mix(2.7,.80,snow)+vec3(.040,.022,.003))*amber*lamps*(.40+.60*max(tips,snow))*(.35+.65*outer);
  col+=(col*mix(2.3,.90,snow)+vec3(.022,.016,.005))*glow*star*(.4+.6*outer);
  // Growing wood carries the spark that woke it in its tips.
  vec3 mid1=vec3(.12,.36,.07);
  float fresh=young*(kind<.5?.25:kind<1.5?.45:1.)*(.35+.65*outer);
  col=mix(col,(col*1.45+vec3(.024,.064,.016))*vec3(1.08,1.08,.78),.75*fresh);
  col+=mix(mid1,glow,.55)*fresh*.9*pow(clamp(tips,0.,1.),3.)*smoothstep(.55,1.,v)*(.4+.6*grain);
  return vec4(burnt(col,left),1.);
}
`

export function crown(group,{base,H,roll,detail,boughs}){
  const cards=[],keep=detail.pick(1,.64,.40),fat=detail.pick(1,1.20,1.52),range=roll.range
  const put=(kind,{h,a,id,ball=undefined},v,long,turn,wide,always=false)=>{
    if(!always&&roll.next()>keep)return
    const near=ball===undefined||role[kind]>3?0:Math.max(0,1-Math.abs(v+.12-ball)/.22)
    cards.push([[h,a,v,long],[id,role[kind]+range(.004,.996),turn,Math.min(.96,wide*(always?1:fat))+Math.floor(3.4*near)]])
  }
  // The leader: upright fronds that lean out in a ring below its tip.
  for(let i=0,n=detail.pick(15,11,8);i<n;i++){
    const q=i/n,long=range(.34,.44)*(1+.25*q)
    put(i%3?'spray':'frond',{h:-1,a:i*2.4,id:.5},q,long,.10+.75*q,long*.5,true)
  }
  for(const b of boughs){
    const {h,id,ball}=b,short=b.short??1,long=lengthOf(h,id)*short,big=.24+.40*(long/REACH)**.7,n=Math.max(2,Math.round(long/.27))
    for(let j=0;j<n;j++){
      const v=(j+.5+range(-.25,.25))/n*short,tip=v**1.5
      if(v<.78)for(const plane of j%2?[0,1]:[0,2])put('core',b,Math.max(.05,v*.92),1,plane,big*(.62-.22*v))
      for(const side of [-1,1]){
        // The glass hangs in a niche of its own.
        if(ball===undefined||Math.abs(v-ball)>.13)put('drape',b,v*.94+.04,big*range(.80,1.10)*(1-.25*tip),side*big*range(.05,.36)*(1-.5*v),big*.46)
        const l=big*range(1.0,1.25)*(1-.38*tip)
        put('frond',b,v*.86+.03,l,side*range(.62,1.02)*(1-.38*v),l*.5)
        const m=big*range(.62,.86)*(1-.2*tip)
        put('spray',b,v*.86+.08,m,side*range(.18,.80)*(1-.3*v),m*.5)
      }
    }
    // The end of a bough: one frond ahead, a twig that hangs and real needles.
    const end=Math.max(big*.62,.32*long)
    put('frond',b,1.04*short-end/long*short*.92,end,range(-.12,.12),end*.5,true)
    put('spray',b,.90*short,big*.55,range(-.3,.3),big*.27,true)
    if(ball===undefined||Math.abs(.95*short-ball)>.13)put('drape',b,.95*short,big*.62,0,big*.32)
    if(detail.level<2)for(let i=0;i<3;i++)put('needle',b,range(.80,.97)*short,big*range(.36,.52),range(-.7,.7),.046,true)
    for(let i=0,m=long>.55?2:1;i<m;i++)if(roll.next()<.80)put('snow',b,short*(m>1?.42+.36*i+range(-.05,.05):.6),long*range(.24,.36),range(-.05,.05)*big,Math.min(.17,big*range(.20,.30)),true)
    if(h>.30&&h<.95&&ball===undefined&&roll.next()<.34)for(let i=0,m=roll.int(1,3);i<m;i++)put('cone',b,short*range(.86,1.02),range(.17,.23)*(1-.25*h),0,range(.040,.050),true)
  }
  // Outer cards first: what they hide is never painted.
  const depth=([[h,,v],[,r]])=>h<0||r>=role.spray?2:r<1?-1:v
  cards.sort((a,b)=>depth(b)-depth(a))
  surface(group,{name:'Boughs',columns:detail.pick(2,2,1),rows:detail.pick(4,3,2),...base,uniforms:{...base.uniforms,sheet:{value:needleSheet()}},
    copies:copiesOf(cards.length,i=>cards[i]),shape:H+card,paint:H+needles})
}
