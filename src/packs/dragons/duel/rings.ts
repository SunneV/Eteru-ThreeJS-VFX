import {Quaternion,Vector3,Vector4} from 'three'
import {copiesOf,dice,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {track} from '../timing.js'
import {glyphAtlas,glyphGLSL} from './glyphs.js'
import {DOORS,TOUCH} from './doors.js'
import {BEAT,DUEL,GOLD,PITCH,RINGS,SIGNS,SKY,eased,held,mix,signAt,struck} from './score.js'

// The incantation as a machine of stone and iron. The signs are written on the
// lake, tear themselves out and lock into a ring. Three greater rings follow,
// each as wide as the last times the golden ratio. They stand up round the mage,
// turn against each other, and the greatest of both sides meet in the middle
// with their teeth and drive each other. The left half is black basalt with
// fire in its grooves, the right half black iron with current in them.
// They stand behind the fight until the wave of the great detonation reaches them. A fifth ring of each side,
// the greatest once more by the golden ratio, is torn out of the lake along the
// pillar and closes under the clouds: out of that one they come, and it breaks on
// the wings of the second.
const {tears,builds,meets,hushes,bird,cries,rushes,hitA,five,crash,widens,gears,bursts,take}=DUEL,FALLS=bursts+.42
// Rings of one side: the four of the score, the stone the mage stands on, and the one in the sky.
const last3=RINGS[3],ALL=[...RINGS,{radius:1.31,wide:2.6,thick:.36,sectors:5},{radius:last3.radius*GOLD,wide:last3.wide*GOLD,thick:last3.thick*GOLD,teeth:last3.teeth*GOLD,sectors:last3.sectors}],EACH=ALL.length
const f=x=>x.toFixed(3)
const shape=grit+`
uniform vec4 uRing[${EACH*2}],uTurn[${EACH*2}],uLife[${EACH*2}];
uniform float uT,spiral;
varying vec3 vAlong,vOut,vAxis;
// Place on the stone: along, out and through it from -1 to 1. Its energy.
varying vec4 vFace;
varying vec3 vGlow;
vec3 turnBy(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec4 joined(vec4 a,vec4 b){return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
vec4 about(vec3 axis,float a){return vec4(axis*sin(a*.5),cos(a*.5));}
// Middle radius, half its width, half its thickness, height of its teeth.
vec4 sizeOf(int k){return ${ALL.map((r,i)=>(i<EACH-1?`k==${i}?`:'')+`vec4(${f(r.radius)},${f(r.wide/2)},${f(r.thick/2)},${f(r.teeth??0)})`).join(':')};}
vec3 surface(vec2 u){
  int r=int(seat.x),k=r-(r/${EACH})*${EACH};
  bool storm=r>=${EACH};
  vec4 z=sizeOf(k),ring=uRing[r],life1=uLife[r];
  float side=storm?1.:-1.,id=seat.y*7.13+seat.x*3.7;
  // Round the cut through it, a square with worn edges, and along the ring.
  float a=u.x*6.2832,c=cos(a),s=sin(a),n=pow(pow(abs(c),9.)+pow(abs(s),9.),-1./9.),v=u.y*2.-1.;
  vec2 x=vec2(c,s)*n*(1.-step(.965,abs(v)));
  float along=clamp(v/.93,-1.,1.),a0=seat.y+ring.w,rad=z.x;
  float tooth=z.w*smoothstep(.66,.40,abs(along))*max(0.,x.x);
  vFace=vec4(along,x,0.);
  // In the axes of the stone itself: out, along, through.
  float b=along*seat.z,far1=rad+x.x*z.y+tooth;
  vec3 own=vec3(cos(b)*far1-rad,sin(b)*far1,x.y*z.z);
  // Where it belongs.
  vec4 q=joined(uTurn[r],about(vec3(0.,0.,1.),a0));
  vec3 at=ring.xyz+turnBy(uTurn[r],vec3(cos(a0),sin(a0),0.)*rad);
  float lit=k==0?trait.w:trait.y,t=uT-trait.y,burst=k==0?${f(FALLS+.10)}+.06*seat.y/6.2832*${SIGNS}.:life1.y;
  float power=smoothstep(0.,.05,uT-lit)*life1.x+1.9*exp(-max(0.,uT-lit)*7.)*step(lit,uT)+1.5*exp(-max(0.,t)*9.)*step(0.,t);
  if(t<0.){
    // Before that it lies in the lake: the signs face up on a golden spiral
    // round the mage, the stones of the great rings on the ground of it.
    float i=floor(seat.y/6.2832*${SIGNS}.+.5),g=k==0?i*2.39996*side+spiral:a0+1.7*(cellular(vec3(id,2.,1.))-.5),far=k==0?2.55+.50*i:rad*(.85+.3*cellular(vec3(id,5.,3.)));
    float shows=k==0?smoothstep(0.,.10,uT-lit)*(1.+.35*exp(-6.*(uT-lit))*sin(26.*(uT-lit))):1.;
    if(k==5)far=3.+9.*cellular(vec3(id,5.,3.));
    vec3 low=k==5?vec3(cos(g)*far,-1.4-z.y,${f(TOUCH.z)}+sin(g)*far):vec3(side*${f(PITCH)}+cos(g)*far,k==0?mix(-.7,.02,shows):-1.4-z.y,sin(g)*far+(k==3?-4.2:0.));
    if(uT<(k==0?lit:trait.x))return vec3(0.,-30.,0.);
    float w=clamp((uT-trait.x)/(trait.y-trait.x),0.,1.),e=w*w*(1.6*w+.4*(1.-w)+.6*w*(1.-w));
    e=min(1.,e);
    // Out of the water, up, over and into its place, faster and faster.
    vec4 flat1=joined(about(vec3(0.,1.,0.),-g),about(vec3(1.,0.,0.),-1.5708)),spin=about(normalize(cellular3(vec3(id,1.,7.))-.5),sin(3.1416*e)*(2.4+2.*cellular(vec3(id,8.,2.)))*(k==0?.55:k==5?2.2:1.));
    if(dot(flat1,q)<0.)flat1=-flat1;
    q=normalize(joined(mix(flat1,q,e),spin));
    // Those for the sky wind themselves round the pillar on their way.
    if(k==5){float round1=g+(4.+3.*cellular(vec3(id,6.,3.)))*w*side,wide1=far*(1.-w)*(1.+5.*w);at=mix(low,at,e)+vec3(cos(round1)-cos(g)*(1.-w),0.,sin(round1)-sin(g)*(1.-w))*wide1*smoothstep(0.,.25,w)*(1.-e);}
    else at=mix(low,at,e)+vec3(0.,1.,0.)*4.*w*(1.-w)*(k==0?1.5:2.+1.2*cellular(vec3(id,3.,3.)));
  }else{
    // It hits its neighbour and rings.
    at+=turnBy(q,vec3(-.16,0.,0.))*exp(-t*13.)*cos(t*60.);
    float gone=uT-burst;
    if(gone>0.){
      vec3 r3=cellular3(vec3(id,4.,9.)),out1=normalize(at-ring.xyz+vec3(0.,.01,0.));
      float push=k==0?.5:k==5?1.7:1.;
      at+=(out1*(4.+13.*r3.x)*push+vec3(0.,3.+9.*r3.y*push,(r3.z-.35)*14.*push))*(1.-exp(-1.2*gone))/1.2+vec3(0.,(k==5?-12.5:-7.5)*gone*gone,0.);
      q=normalize(joined(about(normalize(r3-.5),gone*(2.+5.*r3.z)),q));
      power*=exp(-gone*(k==0?6.:1.1));
      if(at.y<-4.)return vec3(0.,-30.,0.);
    }
  }
  vOut=turnBy(q,vec3(cos(b),sin(b),0.));vAlong=turnBy(q,vec3(-sin(b),cos(b),0.));vAxis=turnBy(q,vec3(0.,0.,1.));
  vFace.w=power;
  vGlow=vec3(life1.z,a0+b,rad*seat.z);
  return at+turnBy(q,own);
}
`
const paint=grit+glyphGLSL+`
uniform float uT;
uniform vec3 deep,body,glow,deep2,body2,glow2;
// The mouth of light of each door and the strongest blow: place, power.
uniform vec4 uMouth[4],uFlash;
varying vec3 vAlong,vOut,vAxis,vGlow;
varying vec4 vFace;
const vec3 MOON=vec3(-.459,.788,.410);
vec4 paint(Hit h){
  int r=int(h.seat.x+.5),k=r-(r/${EACH})*${EACH};
  bool storm=r>=${EACH};
  vec3 d1=storm?deep2:deep,b1=storm?body2:body,g1=storm?glow2:glow,v=h.view,n=h.normal;
  // The wheel in the sky is that on the lake, seen through a glass.
  float z1=k==5?${f(GOLD)}:1.;
  float power=vFace.w,id=h.seat.w,half1=k==0?.75:k==1?.465:k==2?.62:k==4?1.3:.85,thick=k==0?.2:k==1?.21:k==2?.29:k==4?.18:.46;
  // Which side of the stone is this, and where on it, in metres.
  vec3 local=vec3(dot(n,vAlong),dot(n,vOut),dot(n,vAxis));
  bool front=abs(local.z)>.6;
  float long1=vGlow.z/z1;
  vec2 m=front?vec2(vFace.x*long1*(local.z>0.?-1.:1.),vFace.y*half1):vec2(vFace.x*long1,vFace.z*thick);
  vec3 across=front?vAlong*(local.z>0.?-1.:1.):vAlong,up1=front?vOut:vAxis,inside=front?vAxis*sign(local.z):vOut*sign(local.y);
  vec4 a=grit(vec3(m*1.7,id*3.1+h.seat.y)),b=grit(vec3(m*4.9+a.xy,id)),c=grit(vec3(m*(storm?vec2(5.,31.):vec2(15.,15.))+b.zw*.7,id+4.));
  // The engraving is a groove with a floor: what one sees of the floor is
  // shifted by the depth, along the way one looks.
  float cells=k==1||k==2?2.:1.,size=min(long1/cells,half1)*.80;
  vec2 slant=vec2(dot(v,across),dot(v,up1))/max(.35,dot(v,inside));
  vec2 q=m;
  float cell=0.;
  if(front&&cells>1.5){cell=step(0.,m.x);q.x=m.x-(cell-.5)*long1;}
  q/=size;
  vec2 gx=dFdx(m)/size,gy=dFdy(m)/size,shift=slant*.075/size;
  float sign1=id+(cells>1.5?16.+mod(floor(h.seat.y*31.)+cell*5.+float(k)*3.,8.)-(storm?0.:0.):0.);
  float top=0.,low=0.,line=0.,lineLow=0.;
  if(front){top=signAt(q,sign1,gx,gy);low=signAt(q-shift,sign1,gx,gy);}
  // A frame round every sign and a groove along the rim.
  vec2 edge=vec2(long1,half1)-abs(m),edge2=vec2(long1,half1)-abs(m-slant*.05);
  float w=.045,frame=front?.115:.0;
  line=front?smoothstep(w,.018,abs(min(edge.y,k==0?edge.x:9.)-frame)):smoothstep(.05,.02,abs(m.y));
  lineLow=front?smoothstep(w,.018,abs(min(edge2.y,k==0?edge2.x:9.)-frame)):line;
  float pen=.74,cut=max(smoothstep(pen,pen+.10,top),line),floor1=max(smoothstep(pen,pen+.10,low),lineLow),wall=cut*(1.-floor1);
  float halo=max(top*top*top,.8*exp(-abs(min(edge.y,k==0?edge.x:9.)-frame)*13.));
  // Cracks: thin at first, wide before it breaks.
  vec2 slab=broken2(m*1.35+a.xy*.7+id*3.);
  float crack=vGlow.x*smoothstep(.02+.13*vGlow.x*vGlow.x,.0,slab.x);
  // Height of the stone by its picture: the slope catches the light.
  // Grain that is finer than a pixel is left out, or it would glitter.
  float px=length(fwidth(m)),relief=.5*a.x*smoothstep(.45,.10,px)+.3*b.x*smoothstep(.16,.03,px)+.2*c.x*smoothstep(.055,.01,px),lift=(relief*(storm?.016:.060)-.05*cut*smoothstep(.14,.03,px)-.05*crack-.03*smoothstep(.05,.0,slab.x)*(storm?0.:1.))*z1;
  vec3 dx=dFdx(h.pos),dy=dFdy(h.pos),r1=cross(dy,n),r2=cross(n,dx);
  float det=dot(dx,r1);
  n=normalize(abs(det)*n-sign(det)*(dFdx(lift)*r1+dFdy(lift)*r2)+n*1e-9);
  float worn=smoothstep(.80,1.,max(abs(vFace.x),max(abs(vFace.y)*(front?1.:0.),abs(vFace.z)*(front?0.:1.))));
  vec3 tone=storm?mix(vec3(.010,.013,.019),vec3(.052,.062,.082),.6*relief+.25*c.x+.55*worn):mix(vec3(.015,.012,.011),vec3(.085,.070,.060),relief*.9+.35*(c.y-.5)*smoothstep(.055,.01,px)+.30*worn);
  // It came out of the lake: wet, darker below.
  float wet=(k==0?1.:.75)*exp(-max(0.,uT-h.trait.y)*.55),shine=(storm?.40:.14)+.45*wet;
  tone*=1.-.45*wet;
  float nv=clamp(dot(n,v),0.,1.),edge1=pow(max(0.,1.-nv),4.),pw=mix(12.,130.,shine*shine);
  vec3 col=tone*(vec3(.74,.84,1.)*2.3*max(0.,dot(n,MOON))+mix(vec3(.05,.055,.065),vec3(.26,.32,.42),.5+.5*n.y)*1.4);
  col+=vec3(.6,.72,1.)*pow(max(0.,dot(n,normalize(MOON+v))),pw)*(pw+8.)*.016*(.05+.35*shine);
  col+=vec3(.30,.40,.55)*(.02+edge1)*(.15+.5*shine)*smoothstep(-.4,.6,reflect(-v,n).y);
  // The mouths of both sides, each in its own light, and the great blow.
  for(int i=0;i<2;i++){
    vec4 lamp=uMouth[k==5?i+2:i];
    vec3 l=lamp.xyz-h.pos;float l2=dot(l,l)+.5,s1=lamp.w/(1.+l2/(90.*z1*z1));l/=sqrt(l2);
    vec3 tint1=i==0?mix(body,glow,.35):mix(body2,glow2,.45);
    col+=tint1*s1*(tone*3.2*max(0.,.15+.85*dot(n,l))+pow(max(0.,dot(n,normalize(l+v))),pw*.4)*(pw+8.)*.012*(.05+.4*shine)*(storm?.35:.8)+.10*edge1*max(0.,dot(-v,l)));
  }
  vec3 l=uFlash.xyz-h.pos;float l2=dot(l,l)+.5,s1=uFlash.w/(1.+l2/420.);l/=sqrt(l2);
  col+=mix(vec3(1.,.93,.88),mix(glow,glow2,.5),.4)*s1*(tone*2.6*max(0.,dot(n,l))+pow(max(0.,dot(n,normalize(l+v))),pw*.5)*(pw+8.)*.012*(.05+.3*shine)+.22*edge1*smoothstep(-.3,.7,dot(-v,l)));
  // Its energy runs along the ring, both ways, and lies deepest in the grooves.
  float way=vGlow.y*(storm?-3.:3.),pulse=.62+.38*sin(way-uT*7.)+.35*pow(max(0.,sin(way*.5+uT*4.)),8.),e=power*pulse;
  // Molten: white where it runs, red at the banks, a black crust drifts on it.
  float melt=e*(.62+.75*b.x)*(1.-.55*smoothstep(.55,.75,grit(vec3(m*2.6-vec2(uT*.5,0.),id)).z))+.35*(floor1-.5);
  vec3 fire=mix(d1*.5+vec3(.10,.01,.0),b1,smoothstep(.10,.50,melt));
  fire=mix(fire,g1*1.5,smoothstep(.50,1.05,melt));
  if(storm){
    // Current: threads that jump in the groove, a blue mist round them.
    float beat=floor(uT*19.),j=grit(vec3(m*3.2,beat*.37+id)).x,thread=mix(.35,smoothstep(.09,.0,abs(j-.5))+.6*smoothstep(.06,.0,abs(grit(vec3(m*7.,beat*.71+id)).y-.5)),smoothstep(.10,.03,px));
    fire=mix(d1,b1,.45+.3*b.x)*(.55+.5*e)+mix(b1,g1,.75)*thread*(.5+1.3*e);
  }
  float seen=.35*wall+floor1*cut;
  col=mix(col,col*.18,cut);
  col+=fire*min(1.6,e)*(1.75*seen+.22*halo*halo*(front?1.:.4))+fire*crack*(1.2+1.2*power);
  // Close to the lens it is still stone and no wall.
  if(distance(cameraPosition,h.pos)<1.1)discard;
  return vec4(col,1.);
}
`
export function castRings(group,{roll,plan,uniforms,detail,sides=[0,1]}){
  const rows=[],signs=glyphAtlas(roll,detail)
  const own1=dice(plan.seed,29)
  for(const storm of sides)ALL.forEach((ring,k)=>{
    const high=k===5,dicer=high?own1:roll,n=ring.sectors,start=dicer.next()*6.2832
    for(let i=0;i<n;i++){
      const angle=i/n*6.2832,gap=k===4?1:.955
      let from,locks,lit=0,sign=0
      if(k===0){const w=signAt(i,storm);from=w.torn;locks=w.locks;lit=w.lit;sign=plan.orders[storm][i]%8+(storm?8:0)}
      else if(k===4){from=-2;locks=-1;sign=storm?9:0}
      else if(high){
        // It begins where both touch and closes on the far side.
        const spin=(storm?-1:1)*plan.turn*wheelTurn(SKY.spouts+1.1),away=angle+spin-(storm?Math.PI:0),u=Math.abs(Math.atan2(Math.sin(away),Math.cos(away)))/Math.PI
        from=SKY.spouts+.10+.72*u+own1.range(0,.08);locks=from+own1.range(.60,.80);sign=own1.int(0,7)+(storm?8:0)
      }
      else{
        // The stones of a great ring run in one after another, round it.
        const u=((i/n+start/6.2832)%1),t=builds+BEAT*2*(k-1)
        locks=t+BEAT*(1+1.7*u);from=locks-roll.range(.42,.62);sign=k===3?(roll.int(0,7)+(storm?8:0)):storm?8:0
      }
      rows.push([[k+storm*EACH,k===0?i/n*6.2832:angle+(k===4?start:0),Math.PI/n*gap,sign],[from,locks,dicer.next(),lit]])
    }
  })
  const own={uRing:{value:Array.from({length:EACH*2},()=>new Vector4(0,-50,0,0))},uTurn:{value:Array.from({length:EACH*2},()=>new Vector4(0,0,0,1))},uLife:{value:Array.from({length:EACH*2},()=>new Vector4(0,99,0,0))},
    uSigns:{value:signs},spiral:{value:plan.spiral},uGrit:{value:gritTile()}}
  surface(group,{name:'Stones of the incantation',columns:detail.pick(28,20,12),rows:detail.pick(18,12,8),closed:true,uniforms:{...uniforms,...own},detail,shape,paint,copies:copiesOf(rows.length,i=>rows[i])})
  return {signs,pose:ringPose(plan),dispose:()=>signs.dispose(),
    tick(T,pose){
      for(const storm of sides)for(let k=0;k<EACH;k++){
        const r=k+storm*EACH,p=pose(k,storm,T)
        own.uRing.value[r].set(p.at.x,p.at.y,p.at.z,p.spin)
        own.uTurn.value[r].set(p.turn.x,p.turn.y,p.turn.z,p.turn.w)
        own.uLife.value[r].set(p.power,p.burst,p.crack,0)
      }
    }}
}
// How fast the wheels turn, in radians a second, added up once.
const pace=track([[0,0],[meets,0],[meets+.05,.10],[meets+.8,.42],[hushes,1.5],[hushes+.15,1.6],[bird,.9],[bird+1.4,.30],[rushes,.24],[hitA,.30],[five,.55],[five+.3,.95],[crash,1.9],[take,1.9]])
const STEP=1/60,turned=[0];for(let t=0;t<take;t+=STEP)turned.push(turned.at(-1)+pace(t)*STEP)
export const wheelTurn=T=>{const x=held(T/take)*(turned.length-2),i=Math.floor(x);return mix(turned[i],turned[i+1],x-i)}
// Before one comes through the door the two free rings lie down on the lake round
// the mage, one within the other, and nothing crosses the look into the depth.
const LINED=[bird,DUEL.dragon],plane=new Quaternion(),raw=new Quaternion()
export const linedUp=(storm,T)=>eased(LINED[storm]-3.9,LINED[storm]-3.0,T)*(1-eased(LINED[storm]+1.9,LINED[storm]+3.2,T))
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1)
// How bright the grooves are. Before the birth all light is drawn out of them.
export const powerOf=T=>(.42+.30*eased(builds,meets,T)+.45*eased(meets,hushes,T))*(1-.97*eased(hushes,hushes+.12,T)*(1-eased(bird-.02,bird+.04,T)))
  +.9*struck(bird,.5,T)+.8*struck(DUEL.dragon,.5,T)+.12*eased(five-.05,five+.2,T)-.35*eased(cries,rushes,T)*(1-eased(five-.05,five+.2,T))
// Where a ring is, how it lies and turns: k 0 to 3 from the smallest, 4 the
// stone under the mage. storm: 0 or 1.
export function ringPose(plan){
  const flips=[0,1].map(()=>[]),q=new Quaternion(),out={at:new Vector3(),turn:new Quaternion(),spin:0,power:0,burst:99,crack:0},way=plan.turn
  return (k,storm,T)=>{
    const s=storm?1:-1,x=s*PITCH,wheel=wheelTurn(T)*way,rise=eased(builds+BEAT*2*(k-1)+.75,builds+BEAT*2*(k-1)+1.7,T),free=Math.max(0,T-builds)
    out.power=powerOf(T);out.burst=k===4?999:FALLS+.03*(3-k);out.crack=k===4?0:held(.75*eased(gears,bursts,T)+.35*eased(crash,widens,T))*(k===0?.6:1)
    out.turn.identity()
    if(k===5){
      const {at,turn}=DOORS[2+storm];out.at.copy(at);out.turn.copy(turn);out.spin=-s*wheel+(storm?Math.PI/32:0)
      // Whoever breaks through it cracks it, and it goes on turning until it bursts.
      out.power*=storm?1.15:1-.5*eased(bird+1.4,bird+3,T);out.burst=SKY.breaks+(storm?0:.14);out.crack=.9*eased((storm?DUEL.dragon:bird)-.02,SKY.breaks,T)
    }else if(k===4){out.at.set(x,.02,0);out.turn.setFromAxisAngle(X,-Math.PI/2);out.spin=0;out.power*=.8}
    else if(k===0){
      // The ring of signs stands behind the mage like a halo.
      out.at.set(x,3.05+.10*Math.sin(T*1.7+storm),-1.35)
      out.turn.setFromAxisAngle(Y,-s*.22).multiply(q.setFromAxisAngle(X,-.10+.05*Math.sin(T*1.1)))
      out.spin=-way*s*(.35*free+1.2*wheelTurn(T))
    }else if(k<3){
      // It is built lying on the water, lifts off and tumbles slowly.
      const flat=-Math.PI/2,own=k===1?1:-1
      out.at.set(x,mix(.45,k===1?3.3:3.9,rise),k===1?0:-.6)
      out.turn.setFromAxisAngle(Y,own*s*(.25+.16*free*rise+.45*wheelTurn(T))).multiply(q.setFromAxisAngle(X,mix(flat,flat+own*(k===1?.62:1.08),rise)))
      const lined=linedUp(storm,T)
      if(lined>0){
        // It takes the nearer of both faces, chosen once.
        const flip=flips[storm][k]??=(()=>{const t=LINED[storm]-3.4;raw.setFromAxisAngle(Y,own*s*(.25+.16*(t-builds)+.45*wheelTurn(t))).multiply(q.setFromAxisAngle(X,flat+own*(k===1?.62:1.08)));return raw.angleTo(plane.setFromAxisAngle(X,-Math.PI/2))<=raw.angleTo(q.setFromAxisAngle(X,Math.PI/2))})()
        plane.setFromAxisAngle(X,flip?-Math.PI/2:Math.PI/2)
        out.turn.slerp(plane,lined);out.at.z=mix(out.at.z,0,lined);out.at.y=mix(out.at.y,k===1?.34:.62,lined)
      }
      out.spin=own*way*s*(.2*free+1.7*wheelTurn(T)/GOLD**(k-2))
    }else{
      // The great wheel stands up out of the lake behind the mage and is
      // thrown against the other one.
      const up=eased(builds+BEAT*4+.35,meets-.12,T),in1=held((T-meets+.42)/.42)**3,back=T>meets?.10*Math.exp(-(T-meets)*9)*Math.cos((T-meets)*34):0
      out.at.set(x+s*(1.15*(1-in1)+back),mix(.3,1.25,up),-4.2)
      out.turn.setFromAxisAngle(X,-Math.PI/2*(1-up))
      out.spin=-s*wheel+(storm?Math.PI/32:0)
    }
    return out
  }
}
export {SIGNS,Z}
