import {Vector3,Vector4} from 'three'
import {marched} from '../marched.js'
import {hiddenCode} from './hidden.js'

// Two rivers of power and the whirl they turn into where they meet, as one
// body: every part of it is joined softly to the next, so nothing sits on
// something else. The rivers run in from both sides and become the arms of a
// whirl that winds itself up: one arm is fire, the other is storm, and between
// them lies a seam of white light. It is marched through in metres of the lake.
// A single river without a whirl is a breath: `cone` lets it open on its way.
const paint=hiddenCode+`
// Mouths: place and width of each river. The whirl: its middle and its size.
uniform vec4 uMouthA,uMouthB,uWhirl;
// Where each river ends and how much of it is there.
uniform vec4 uEndA,uEndB;
// Seconds, how white it flashes, how a river opens on its way, its number.
uniform vec4 uRun;
uniform vec3 uAxis,uRight,uUp;
float big,pit,tiny,side,near1,late;
// x how far from the skin of a river, y how far along it, z the way round it.
vec3 river(vec3 p,vec4 from,vec4 to,float turn){
  vec3 way=to.xyz-from.xyz;float whole=length(way)+1e-3,h;way/=whole;
  vec3 q=p-from.xyz;float free1=dot(q,way);h=clamp(free1,0.,whole);q-=way*h;
  vec3 x=normalize(cross(way,vec3(.11,1.,.07))),y=cross(way,x);
  float round1=atan(dot(q,y),dot(q,x)),u=h/whole;
  // Thin at the mouth, then the whole width. Strands wind round it.
  float girth=from.w*(mix(.09,1.,smoothstep(0.,.30,u))+uRun.z*u*(1.2+4.6*u))*(1.+.15*sin(2.*round1+turn*(h*.42-uRun.x*8.5))+.07*sin(3.*round1-turn*(h*.9-uRun.x*13.)));
  // A breath runs out into tongues and has no round end.
  girth*=mix(1.,.06+.94*pow(max(0.,1.-pow(u,3.)),.7),min(1.,uRun.z));
  return vec3(length(q)-girth*to.w,free1,round1);
}
float ridge(float x){return min(1.,abs(2.*x-1.)*1.75);}
// What flows in it: threads that lie along its arms and are drawn into its
// middle. coil: the way round it, unwound.
float coil;
// How near the lens the place is that is looked at: there it has finer folds.
float closeUp,fibre,vein;
vec4 drawn(vec3 s,float r,float fine1,vec3 warp,float off){
  vec3 q=vec3(cos(coil),sin(coil),0.)*fine1*(1.+.7*s.z)*(.55+.45*r);
  q.z=s.z*fine1*.6+r*fine1*.26+uRun.x*(.75+.16*fine1);
  return grit(q+warp+off);
}
float field(vec3 p,float fine){
  vec3 q=p-uWhirl.xyz;
  float R=uWhirl.w,v=1e3,r=9.,c=0.;
  vec3 s=vec3(9.);
  if(R>.2){
    s=vec3(dot(q,uRight),dot(q,uUp),dot(q,uAxis))/R;r=length(s.xy);
    float left=max(0.,1.-r),wind=4.6*pow(left,1.2),psi=atan(s.y,s.x)-wind,steep=r*5.5*pow(left+.02,.2);
    c=cos(psi);coil=psi;
    float across=r*abs(sin(psi))/sqrt(1.+steep*steep);
    float arm=length(vec2(across*1.12,s.z*.92))-mix(.150,.105,smoothstep(.15,1.,r))+max(0.,r-1.02)*.9;
    v=join(arm,length(s*vec3(1.,1.,1.12))-.235,.17);
    v=join(v,length(vec2(max(0.,r-.72),s.z*1.5))-.012,.10)*R;
  }
  vec3 a=uEndA.w>.01?river(p,uMouthA,uEndA,1.):vec3(1e3,0.,0.),b=uEndB.w>.01?river(p,uMouthB,uEndB,-1.):vec3(1e3,0.,0.);
  float w=min(a.x,b.x),d=join(join(v,a.x,max(.4,R*.20)),b.x,max(.4,R*.20));
  // Close to the whirl everything moves with it.
  float share=R>.2?1.-smoothstep(.98,1.42,length(q)/R+.12*sin(q.y*.7/max(1.,R*.2)+uRun.x*2.)):0.;
  side=mix(a.x<b.x?-1.:1.,c*smoothstep(0.,.16,r),share);near1=share;
  big=pit=tiny=.45;late=vein=fibre=0.;
  float size=max(1.2,mix(max(uMouthA.w,uMouthB.w)*1.1,R*.42,share));
  vec3 own=a.x<b.x?a:b,from1=a.x<b.x?uMouthA.xyz:uMouthB.xyz,to1=a.x<b.x?uEndA.xyz:uEndB.xyz;
  // A breath opens like a cone: its folds grow with it, or it would be a skin.
  float cone=min(1.,uRun.z),gone=clamp(own.y/distance(from1,to1),0.,1.2),swell=size*mix(1.,clamp(.16+uRun.z*gone*1.9,1.,3.4),cone*(1.-share));
  late=cone*(1.-share)*smoothstep(.40,1.05,gone);
  if(d>swell*.5)return d*.72;
  vec4 g,h,e=vec4(.5);
  // How wide it is may change what lies along it, never how far the seconds
  // have carried it: that would tear at it whenever it swells.
  float turn=a.x<b.x?1.:-1.,run=own.y*mix(.17,.074,cone)/clamp(max(uMouthA.w,uMouthB.w)*.46,.6,1.5)-uRun.x*(turn>0.?6.2:7.8),ang=own.z+turn*(own.y*mix(.30,.07,max(.94*cone,smoothstep(3.1,5.1,max(uMouthA.w,uMouthB.w))))-uRun.x*6.5);
  // A wide flame has more folds, not greater ones, and its blunt end has them too.
  float lobes=1.15;
  if(uRun.z>.01)lobes+=.24*length(p-from1-normalize(to1-from1)*own.y);
  vec3 along=vec3(cos(ang)*lobes,sin(ang)*lobes,run+turn*3.);
  if(share<.99){g=grit(along);h=grit(along*vec3(2.2,2.2,2.6)+(g.yzw-.5)*mix(.9,1.9,smoothstep(3.4,5.6,size)));if(fine>.5)e=grit(along*vec3(5.,5.,6.4)+(h.yzw-.5)*1.1);g.x=ridge(g.x);h.x=ridge(h.x);e.x=ridge(e.x);
    if(fine>.5&&closeUp>.02){
      // Fibres that lie along the river and wind round it, not a skin of bubbles.
      vec2 rim=vec2(cos(ang),sin(ang));
      vec4 k=grit(vec3(rim*4.6,run*.62+turn*3.)+(g.yzw-.5)*.8),o=grit(vec3(rim*11.,run*1.3+turn*7.)+(k.yzw-.5)*.9);
      fibre=smoothstep(.30,.70,.55*k.x+.45*o.x);
      // Current jumps in it: long veins, another set every sixteenth of a second.
      float jump1=floor(uRun.x*16.);vec4 v1=grit(vec3(rim*1.7,own.y*.055+jump1*.37)+(k.yzw-.5)*.42);
      vein=smoothstep(.040,.004,abs(v1.y-.5))*smoothstep(.34,.52,v1.z)+.8*smoothstep(.028,.003,abs(v1.w-.5))*smoothstep(.42,.58,v1.x);
      g.x=mix(g.x,.35*g.x+.65*(1.-fibre),closeUp*.8);h.x=mix(h.x,1.-fibre,closeUp*.8);e.x=mix(e.x,ridge(o.x),closeUp*.85);}
  }
  if(share>.01){
    vec4 g2=drawn(s,r,1.5,vec3(0.),0.),h2=drawn(s,r,4.1,(g2.yzw-.5)*.7,3.);g2.x=ridge(g2.x);h2.x=ridge(h2.x);
    g=share<.99?mix(g,g2,share):g2;h=share<.99?mix(h,h2,share):h2;
    if(fine>.5){vec4 e2=drawn(s,r,10.,(h2.yzw-.5)*.8,7.),e3=drawn(s,r,23.,(e2.yzw-.5)*.7,1.);e2.x=mix(ridge(e2.x),ridge(e3.x),.42);e=share<.99?mix(e,e2,share):e2;}
  }
  big=g.x;pit=h.x;tiny=e.x;
  side+=1.15*(g.y-.5)+.65*(h.z-.5);
  return (d-swell*(mix(.34,.17,near1)*(big-.56+.10*(1.-near1))+mix(.17,.135,near1)*(pit-.46)+(fine>.5?(.06+.05*min(1.,uRun.z)+.045*near1)*(tiny-.4):0.))+min(1.,uRun.z*3.)*swell*3.9*smoothstep(.22,.95,gone)*max(0.,.6*g.z+.4*h.y-.36))*.72;
}
void main(){
  vec3 d;vec2 way=through1(d);float to=way.y;
  if(to<=way.x)discard;
  vec3 shadow=whirlRay(vEye,vEye+d*to);
  // How coarse the walk is: fine in a river, coarser in the whirl.
  float R=uWhirl.w,thin=clamp(.15*max(uMouthA.w,uMouthB.w),.26,.60)*(1.+1.3*min(1.,uRun.z)),coarse=max(.34,R*.046),unit=thin,veil=1.,x=way.x+unit*dither()*.6;
  vec3 light=vec3(0.);
  float cover=0.;
  for(int i=0;i<STEPS;i++){
    vec3 q=vEye+d*x;
    closeUp=smoothstep(46.,14.,x);
    float D=field(q,1.),fold=big,small=pit,crumb=tiny,which=side,share=near1,old=late,spun=fibre,lines=vein;
    unit=mix(thin,coarse,share);
    float mass=smoothstep(.05*unit,mix(-.55,-.34,share)*unit,D),pace=D>0.?max(D*.85,unit*.30):unit*(.32+.36*float(i)/float(STEPS));
    if(mass>.004){
      vec3 in1=uWhirl.xyz-q;float l=length(in1)/max(1.,R);
      float slope=clamp((field(q+KEY*unit*.8,0.)-D)/(unit*.58),-1.,1.),shade=exp(-max(0.,-field(q+KEY*unit*2.4,0.))/unit*1.1);
      float open=R>.2?exp(-max(0.,-field(q+in1*.30,0.))/unit*.8):0.;
      float top=mix(fold*.52+small*.30+crumb*.18,fold*.26+small*.36+crumb*.38,share),crease=smoothstep(.05,.6,fold)*(.35+.65*small)*(.6+.4*crumb),storm=smoothstep(-.16,.16,which),seam=exp(-abs(which)*(6.+3.*l))*mix(.12,1.,share);
      float hot=1.12-.27*min(1.,uRun.z*4.)-(.90+.12*share)*top+.55*exp(-l*2.6)*share+uRun.y*(.6-.36*share)+(1.-share)*.16-.30*old,deepIn=smoothstep(0.,-1.6*unit,D);
      // Fire: white in its folds, black soot on the backs that turn to the eye.
      float soot=smoothstep(.52,.76,top+(.46*l-.26)*share+.20*old-.26*deepIn-(.4-.3*share)*uRun.y);
      vec3 smoke=mix(vec3(.007,.0055,.006),vec3(.070,.055,.050),crease*(.3+.7*max(0.,slope)))*(.25+1.5*shade*max(0.,.3+.7*slope));
      vec3 flame=mix(heated(hot*1.05)*(.75+.55*(1.-crumb)),smoke+mix(body,glow,.15)*open*mix(.55,.30,share)*exp(-l*1.5)*(1.-.75*fold)*(1.-.7*small)*(1.3-crumb),soot);
      // Storm: a dark cloud that burns blue from the inside, with threads of
      // current that jump in its folds.
      float beat=floor(uRun.x*17.);vec3 jump=vec3(0.);jump.xz=beat*vec2(.37,.11);float j=mix(grit(q*(.256/thin)+jump).x,grit(q*(.256/coarse)+jump).x,share),thread=mix(smoothstep(.055,.0,abs(j-.5))*smoothstep(.75,.25,fold),lines,closeUp*(1.-share));
      vec3 cloud=mix(vec3(.007,.010,.018),mix(vec3(.075,.098,.150),vec3(.034,.050,.092),share),crease*(.35+.65*max(0.,slope)))*(.35+1.6*shade*max(0.,.3+.7*slope));
      float core1=smoothstep(.62,1.35,hot+.25*deepIn);
      vec3 volt=cloud+mix(deep2,body2,.6)*(mix(.18,.24,share)+.9*core1)*(1.-.75*fold)+vec3(.62,.90,1.30)*(1.1*core1*core1*core1+1.5*thread)+mix(body2,glow2,.4)*open*.45*exp(-l*1.4);
      volt+=closeUp*(1.-share)*(mix(body2,glow2,.22)*1.45*pow(spun,2.2)+vec3(.50,.84,1.36)*.55*smoothstep(.76,1.,spun)-cloud*.72);
      vec3 lit=mix(flame,volt,storm)+vec3(1.45,1.30,1.50)*seam*(.10+1.1*exp(-l*3.2))*(1.-.6*top);
      lit+=mix(vec3(1.,.95,.9),mix(glow,glow2,storm),.35)*(1.9*exp(-l*l*15.)*share*(1.2-.8*top)+uRun.y*1.6*exp(-l*1.7));
      // Hidden samples still absorb the river behind them. Attenuate only
      // their contribution, otherwise a dense beam would shine through.
      float cut=1.-exp(-mass*pace/unit*1.55);
      float visible=veil*cut*(1.-whirlCover(shadow,x));
      light+=visible*lit;cover+=visible;veil*=1.-cut;
      if(veil<.02)break;
    }
    x+=pace;
    if(x>to)break;
  }
  if(cover<.004)discard;
  gl_FragColor=vec4(light,cover);
}`
// Returns (state) for one frame: {t, a:[mouth,width,end,power], b: the same,
// at, size, flash, cone}. A width of 0 leaves a river out.
export function maelstrom(group,{uniforms,detail,seed=1}){
  const V=()=>({value:new Vector4()}),D=()=>({value:new Vector3()}),own={uMouthA:V(),uMouthB:V(),uEndA:V(),uEndB:V(),uWhirl:V(),uRun:V(),uAxis:D(),uRight:D(),uUp:D()}
  const {mesh,reset,reach,fit}=marched(group,{name:'Rivers and the whirl',order:5.5,steps:detail.pick(64,38,20),uniforms,own,paint}),axis=own.uAxis.value,right=own.uRight.value,p=new Vector3()
  return ({t,a=undefined,b=undefined,at,size=0,flash=0,cone=0})=>{
    const on=[a,b].map(s=>s&&s.width*s.power>.01)
    mesh.visible=on[0]||on[1]||size>.2
    if(!mesh.visible)return
    reset()
    // It stands across the way of both rivers, leans and sways like a top.
    axis.set(.34*Math.sin(t*.83),.36+.22*Math.sin(t*1.31+1),.95).normalize()
    if(a&&b)right.copy(b.mouth).sub(a.mouth);else right.set(1,0,0)
    right.addScaledVector(axis,-right.dot(axis)).normalize();own.uUp.value.crossVectors(axis,right)
    own.uWhirl.value.set(at.x,at.y,at.z,size);own.uRun.value.set(t,flash,cone,seed)
    if(size>.2)reach(at,size*1.5+1)
    ;[a,b].forEach((s,i)=>{
      const from=own[i?'uMouthB':'uMouthA'].value,to=own[i?'uEndB':'uEndA'].value
      if(!on[i]){to.set(0,0,0,0);from.set(0,0,0,0);return}
      from.set(s.mouth.x,s.mouth.y,s.mouth.z,s.width)
      // A river ends where its arm of the whirl begins.
      p.copy(s.end??at);if(!s.end)p.addScaledVector(right,(i?1:-1)*size*.86)
      to.set(p.x,p.y,p.z,s.power);reach(p,s.width*(1.5+cone*5.6)*s.power+1);reach(s.mouth,s.width+1)
    })
    fit()
  }
}
