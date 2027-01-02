import {Vector3,Vector4} from 'three'
import {marched} from './marched.js'
import {STORM,TARGET,eased} from './timing.js'

// The breath and what it does to the valley, as one body. The river of light
// comes out of the mouth, breaks on the rock, runs out over the ground as a
// ring that rolls, is thrown up again on its far side, and turns into black
// cloud where it cools. When the breath ends the ball under it goes off: the
// same body swells, rises on a stem and is driven apart by the wings that land
// in it. A ray walks through all of it at once, so cloud stands before the
// light, the light falls on every fold that sees it, and the dragon is inside.
const {spits,widens,spent,lands,slams}=STORM,STRUCK=spits+.066,GONE=spent+4.1
const paint=`
// The mouth and how wide the river is; the middle of the ball and its radius.
uniform vec4 uMouth,uCore;
// Radius of the ring, how thick it is, how thick the stem is, how big a billow is.
uniform vec4 uForm;
// The way it is thrown on over the ground, how high its crown stands, how thick that is.
uniform vec4 uThrown;
// How hot, how far its tail has left the mouth, how much is eaten, how far it is driven apart.
uniform vec4 uHeat;
// Metres a second it flows.
uniform float uFlow;
uniform vec3 uHit;
float big,pit,tiny,river,along1,far1,braid,girth1,collar;
vec3 toRiver;
float ridge(float x){return min(1.,abs(2.*x-1.)*1.75);}
float field(vec3 p,float fine){
  // The river: thin at the mouth, lumps of power run down it, it flares where it strikes.
  vec3 way=uHit-uMouth.xyz;float whole=length(way);way/=whole;
  vec3 b=p-uMouth.xyz;float h=clamp(dot(b,way),uHeat.y*whole,whole),k=h/whole;vec3 q=b-way*h;
  float r1=length(q),lump=grit(vec3(h*.21-uT*6.1,3.,1.)).x,pulse=.5+.5*sin(h*.82-uT*34.),flare=smoothstep(whole-3.4,whole,h);
  // Collars of pressed light run down it, one after another.
  collar=pulse*pulse*pulse*pulse;
  float wide=uMouth.w*mix(.060,1.,pow(smoothstep(0.,.68,k),1.2))*(.72+.46*lump+.14*collar)*(1.+.17*sin(2.*atan(dot(q,vec3(0.,1.,0.)),dot(q,cross(way,vec3(0.,1.,0.)))+1e-5)+h*.95-uT*9.)*smoothstep(.10,.45,k))*(1.+.85*flare*flare);
  // When the breath is over it thins out from the mouth on and tears into threads.
  wide*=mix(1.,smoothstep(-.04,.62,(k-uHeat.y)/(1.02-uHeat.y)+.55*(lump-.5)),min(1.,uHeat.y*9.))*(1.-.45*uHeat.y);
  float dB=uMouth.w>.01?r1-wide:1e3;
  toRiver=-q/max(.01,r1);far1=r1;along1=h;girth1=max(.03,wide);braid=0.;
  // The ball, its stem, the ring on the ground and the sheet between them. All of
  // it goes on straight down under the place it struck: where the land falls away
  // the smoke stands on it and does not hang over it.
  p.y=max(p.y,uHit.y+.02);
  vec3 c=p-uCore.xyz,g=p-uHit;
  float r=length(g.xz),a=r>1e-4?atan(g.z,g.x):0.,S=uForm.w;
  vec4 lobe=grit(vec3(cos(a)*.85,sin(a)*.85,uT*.05));
  // Tongues of it run further than others, and stand higher: no ring from a mould.
  vec4 reach1=grit(vec3(cos(a)*2.3,sin(a)*2.3,3.+uT*.09));
  float finger=reach1.x,ringAt=uForm.x*(.62+.44*lobe.x+.36*reach1.y),tube=uForm.y*(.40+.72*lobe.y+.62*reach1.z);
  // Seen from above a ball would be a circle: it bulges where the fire breaks out.
  float d=length(c*vec3(1.,1.14,1.))-uCore.w*(.60+.46*lobe.z+.40*reach1.w);
  d=join(d,length(vec2(r,max(0.,g.y-uCore.y+uHit.y)))-uForm.z*(1.+.55*exp(-g.y*.7)),S*.9);
  d=join(d,length(vec2(max(0.,r-ringAt),g.y))-.28*tube-.12,S*.6);
  // It stands on its widest place: no bowl. A skirt of dust runs out from its foot.
  d=join(d,length(vec2(r-ringAt,max(0.,g.y-tube*.62)*1.12))-tube,S*.7);
  d=join(d,length(vec2(max(0.,r-ringAt*(1.16+.30*finger)-tube),max(0.,g.y)*1.5))-.16*tube-.05,S*.45);
  // The crown that is thrown up round it, highest on the far side, a heavy
  // head on every tongue of it.
  float side1=dot(g.xz/max(.01,r),uThrown.xy);
  float tall1=uThrown.z*(.26+.74*smoothstep(-.8,1.,side1))*(.30+.75*lobe.z+.75*finger),up=clamp(g.y/max(.3,tall1),0.,1.);
  d=join(d,length(vec2((r-uForm.x*(.12+.40*lobe.w)-g.y*(.40+.30*side1+.75*finger*finger))*.84,max(0.,g.y-tall1)))-uThrown.w*(.30+.70*up*up*(3.-2.*up)),S*1.1);
  river=smoothstep(.9,-.6,(dB-d)/max(.4,uMouth.w));
  d=join(d,dB,max(.35,uMouth.w*.8));
  big=pit=tiny=.45;
  float swell=mix(S,wide*.30,river);
  if(d>swell*.62)return d*.74;
  // Its noise is carried by the flow. Two takes follow each other, so it never
  // stands and never winds up.
  vec3 out1=normalize(c+vec3(0.,uCore.w*.4,0.)+.001)*uFlow;out1.y+=uFlow*.22;
  vec4 n1=vec4(0.),n2=vec4(0.),n3=vec4(0.);
  vec2 round1=vec2(dot(q,normalize(cross(way,vec3(1.,.13,.2)))),dot(q,normalize(cross(way,vec3(.11,1.,.07)))));
  // On its very axis there is no angle.
  float spin=(dot(round1,round1)>1e-8?atan(round1.y,round1.x):0.)+h*.30-uT*7.;
  for(int i=0;i<2;i++){
    float ph=fract(uT*1.55+.5*float(i)),w=1.-abs(2.*ph-1.);
    vec3 s=(p-out1*(ph-.5)/1.55)*(.92/S)+float(i)*vec3(5.3,2.1,7.7);
    vec4 e1=grit(s*.50);s+=(e1.yzw-.5)*.75;
    vec4 e2=grit(s),e3=grit(s*2.25+(e2.yzw-.5)*.95);
    n1+=w*vec4(ridge(e2.x),e2.yzw);n2+=w*vec4(ridge(e3.x),e3.yzw);
    if(fine>.5){vec4 e4=grit(s*5.1+(e3.yzw-.5)*1.2),e5=grit(s*11.7+(e4.yzw-.5)*1.2);n3+=w*vec4(.65*ridge(e4.x)+.35*ridge(e5.x),e4.yzw);}
  }
  if(river>.01){
    vec3 s=vec3(cos(spin)*1.15,sin(spin)*1.15,h*.21-uT*8.4);
    vec4 f1=grit(s),f2=grit(s*vec3(2.4,2.4,2.2)+(f1.yzw-.5)*.9),f3=grit(s*vec3(5.6,5.6,4.7)+(f2.yzw-.5)*1.1);
    // Filaments of current are wound round it like the strands of a rope.
    float wind=spin+h*.34-uT*4.+(f2.y-.5)*1.5;
    vec4 w1=grit(vec3(cos(wind)*1.25,sin(wind)*1.25,h*.055-uT*2.1)),w2=grit(vec3(cos(-wind*2.)*1.6+4.,sin(wind*2.)*1.6,h*.13-uT*4.7));
    braid=smoothstep(.085,.012,abs(w1.x-.5))+.65*smoothstep(.070,.010,abs(w2.y-.5));
    n1=mix(n1,vec4(ridge(f1.x),f1.yzw),river);n2=mix(n2,vec4(ridge(f2.x),f2.yzw),river);n3=mix(n3,vec4(ridge(f3.x),f3.yzw),river);
  }
  big=n1.x;pit=n2.x;if(fine>.5)tiny=n3.x;
  d-=swell*(.58*(big-.50)+.27*(pit-.46)+(fine>.5?.125*(tiny-.42):0.));
  // It is eaten from its thin places, and the wings drive it apart.
  float eaten=uHeat.z;
  d+=S*(eaten*(1.9*(n1.z-.30)+1.2*(n2.y-.42)+.5*eaten)*(1.-river));
  if(uHeat.w>.01)d=max(d,uHeat.w*(1.+.28*(n1.y-.5))-r-.18*g.y);
  return d*.74;
}
vec3 plasma(float h){
  vec3 c=mix(vec3(0.),mix(deep,body,.55)*.60,smoothstep(.06,.36,h));
  c=mix(c,body*1.15,smoothstep(.34,.66,h));
  c=mix(c,mix(body,glow,.7)*1.55,smoothstep(.62,.98,h));
  return mix(c,vec3(.74,.93,1.22)*2.3,smoothstep(.96,1.46,h));
}
void main(){
  vec3 d;vec2 span=through1(d);float to=span.y;
  if(to<=span.x)discard;
  float S=uForm.w,veil=1.,thin=clamp(uMouth.w*.20,.10,.34),coarse=max(.16,S*.235),x=span.x+coarse*dither()*.7;
  vec3 light=vec3(0.);
  float beat=floor(uT*16.);
  for(int i=0;i<STEPS;i++){
    vec3 q=vEye+d*x;
    float D=field(q,1.),fold=big,small=pit,crumb=tiny,beam=river,near1=far1,rope=braid,part=far1/girth1,ring1=collar;vec3 toBeam=toRiver;
    float unit=mix(coarse,thin,beam)*(1.+.9*uHeat.z),mass=smoothstep(.06*unit,-mix(.62,.40,beam)*unit,D)*mix(1.,.55,uHeat.z*uHeat.z);
    float pace=D>0.?max(D*.92,unit*.34):unit*(.36+.44*float(i)/float(STEPS));
    // Cloud that is right at the lens would only be a grey wall.
    mass*=smoothstep(1.6,8.5,x);
    if(mass>.004){
      vec3 in1=uCore.xyz-q;float l=length(in1),l1=l/max(1.2,uCore.w);in1/=l+.01;
      // One direction for the light: to the river if that is nearer, else into the ball.
      float byRiver=uMouth.w*3.4/(1.+near1*near1*.10),byBall=uHeat.x*uHeat.x*3.1/(.55+l1*l1*1.5);
      vec3 L=normalize(toBeam*byRiver+in1*byBall+vec3(0.,.001,0.));
      float slope=clamp((field(q+KEY*unit*.8,0.)-D)/(unit*.55),-1.,1.),sees=field(q+L*unit*1.5,0.),face1=clamp((sees-D)/(unit*1.0),-1.,1.),shade=exp(-max(0.,-sees)/unit*1.15);
      float top=fold*.50+small*.31+crumb*.19,crease=smoothstep(.05,.62,fold)*(.35+.65*small)*(.55+.45*crumb),deepIn=smoothstep(0.,-1.5*unit,D);
      // Cooling: white in the middle, blue in its folds, black on its backs and far out.
      float hot=mix(uHeat.x*(1.52*exp(-l1*.82)+.16)-(1.14+.80*max(0.,uHeat.x-1.))*top+.30*deepIn*uHeat.x+(uMouth.w>.01?1.45*exp(-near1/(uMouth.w*1.25)):0.)*(1.15-.55*top),1.50-1.16*top+.66*deepIn+.56*smoothstep(.80,.12,near1/max(.2,uMouth.w)),beam);
      vec3 cloud=mix(vec3(.0036,.0048,.0082),vec3(.036,.049,.076),crease*(.34+.66*max(0.,slope)))*(.40+1.5*max(0.,.3+.7*slope));
      vec3 lit=cloud+(cloud*3.2+vec3(.010,.015,.024))*mix(body,glow,.55)*(byRiver+byBall)*(.30+2.3*max(0.,.25+.75*face1))*shade*(1.-.55*top);
      // Current that jumps in the folds of the black cloud.
      vec3 jump=vec3(beat*.37,0.,beat*.11);
      // Looked up on the skin, not where the walk happens to stand, or it breaks into stripes.
      vec3 skin=q+d*clamp(D*1.35,-unit*2.,0.);
      vec4 j1=grit(skin*(.40/S)+jump),j2=grit(skin*(1.6/S)+(j1.yzw-.5)*.8-jump);float j=abs(.74*j1.x+.26*j2.x-.5),thread=(.14*smoothstep(.013,.002,j)+.10*smoothstep(.060,.0,j))*smoothstep(.85,.30,fold)*smoothstep(.54,.66,grit(skin*(.42/S)-jump.zyx).y)*(1.-.8*min(1.,uHeat.z*4.+uHeat.y))*(1.-.8*deepIn)*smoothstep(3.,13.,x);
      lit+=mix(body,vec3(.70,.90,1.25),.55)*thread*(2.6+2.6*uHeat.x)*pow(max(0.,1.-uHeat.z),1.6)*(1.-smoothstep(.5,6.,uHeat.w)); // rags of smoke carry no current: it would hang in the air by itself
      float burns=smoothstep(.06,.40,hot);
      lit=mix(lit,plasma(hot)*(.80+.45*(1.-crumb)),burns);
      // The river is seen into: a white heart of a third of its width, round it
      // blue light one can look through, and in that the bright strands.
      float heart=smoothstep(.44,.20,part+.20*(fold-.5)-.12*ring1),shell=smoothstep(.34,.62,part),strand=min(1.3,rope)*shell;
      vec3 stream=mix(mix(deep,body,.30)*(.20+.55*small*small+.40*ring1),vec3(.72,.92,1.24)*1.9,heart)+mix(body,vec3(.72,.92,1.24),.40)*strand*1.7;
      float flows=beam*smoothstep(0.,.25,beam);
      lit=mix(lit,stream,flows);
      float cut=1.-exp(-mass*pace/unit*1.7*mix(1.,.05+.10*small*small+.5*heart+.55*strand,flows));
      light+=veil*cut*lit;veil*=1.-cut;
      if(veil<.02)break;
    }
    x+=pace;
    if(x>to)break;
  }
  float cover=1.-veil;
  if(cover<.004)discard;
  gl_FragColor=vec4(light,cover);
}
`
const grown=(x,quick)=>1-Math.exp(-Math.max(0,x)*quick)
// mouth(T,out): where the breath leaves the head at that second.
export function onslaught(group,{uniforms,detail,mouth}){
  const V=()=>({value:new Vector4()}),hit=new Vector3(TARGET[0],-.1,TARGET[2]),own={uMouth:V(),uCore:V(),uForm:V(),uThrown:V(),uHeat:V(),uFlow:{value:0},uHit:{value:hit}}
  const {mesh,reset,reach,fit}=marched(group,{name:'Breath and blow of the storm',order:5.2,steps:detail.pick(84,46,24),uniforms,own,paint,floor:-7}),from=new Vector3(),away=new Vector3(),p=new Vector3()
  // It is thrown on where the breath was going.
  mouth((widens+spent)/2,from);away.copy(hit).sub(from).setY(0).normalize()
  return (T,force=1)=>{
    mesh.visible=T>STRUCK&&T<GONE
    if(!mesh.visible)return
    reset()
    const n=T-STRUCK,a=T-widens,e=T-spent,wide=(.98*eased(widens-.05,widens+.06,T)+.75*(a>0?Math.exp(-(((a-.10)/.11)**2)):0)+.05*Math.sin(T*47)*eased(widens,widens+.1,T))*(1-.55*eased(spent,spent+.22,T))*force,lost=eased(spent-.02,spent+.24,T)
    mouth(T,from)
    const ball=1.25*grown(n,9)+1.9*grown(a,3)+6.3*grown(e,5.2)+.62*Math.max(0,e),high=.35+.9*grown(a,1.5)+7.6*grown(e,1.15)
    const ring=.5+2.1*grown(n,4.6)+5.4*grown(a,1.6)+9.*grown(e,2.7)+.8*Math.max(0,e),tube=.36*grown(n,7)+1.15*grown(a,1.8)+1.35*grown(e,1.7),far=3.4*grown(n,5)+2.3*grown(a,2.3)+6.2*grown(e,2.4),thick=.5*grown(n,5)+1.55*grown(a,1.9)+1.7*grown(e,2)
    const heat=T<widens?.34+1.15*Math.exp(-Math.max(0,n)*6.5):T<spent?.34+.86*grown(a,16)+.55*Math.exp(-a*5):1.62*Math.exp(-e*1.25)+2.6*Math.exp(-e*12)
    own.uMouth.value.set(from.x,from.y,from.z,lost<.999?wide*1.42:0)
    own.uCore.value.set(hit.x+.4*Math.sin(T*1.3)*grown(e,1),hit.y+high,hit.z+.4*Math.cos(T*1.1)*grown(e,1),ball*force)
    own.uForm.value.set(ring,tube,.35+.75*grown(a,2)+1.3*grown(e,3),.12+.88*grown(n,22)+.85*grown(a,2.4)+1.0*grown(e,2.4))
    own.uThrown.value.set(away.x,away.z,far*force,thick)
    own.uHeat.value.set(heat*force,lost,eased(.55,3.35,e),e>0?13*eased(lands-.75,lands-.05,T)+9*eased(slams,slams+1.5,T):0)
    own.uFlow.value=2.2+5.5*Math.exp(-Math.max(0,n)*4)+7.5*eased(widens-.02,widens+.1,T)*(1-eased(spent,spent+1.4,T))+9*(e>0?Math.exp(-e*2.6):0)
    const S=own.uForm.value.w
    if(wide>.02&&lost<.999)reach(from,wide*2.4+.6)
    const over=ring*.30+far*1.05+thick+S;reach(p.set(hit.x,hit.y+far*force*1.2,hit.z),thick+S);reach(p.set(hit.x+away.x*over*.6,1,hit.z+away.z*over*.6),over*.75);reach(p.copy(own.uCore.value),ball+S*.9)
    const run=ring*1.62+tube*1.75+S*1.3;reach(p.set(hit.x,hit.y+tube*.6,hit.z),0);reach(p.set(hit.x,hit.y-6.4,hit.z),.2)
    for(const [x,z] of [[-run,-run],[run,run]])reach(p.set(hit.x+x,hit.y+tube,hit.z+z),tube*1.4+S*.5)
    fit()
  }
}
