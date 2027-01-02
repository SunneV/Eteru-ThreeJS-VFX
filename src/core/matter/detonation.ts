import {BackSide,BoxGeometry,CustomBlending,Mesh,OneFactor,OneMinusSrcAlphaFactor,Vector4} from 'three'
import {fxMaterial} from '../material.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'
import {heat} from './fire.js'
import {grit,gritTile} from './grit.js'

// A big blow as one body of fire and smoke. A core swells up, arms of it are
// thrown out low over the ground and steeply into the sky, all of them grow out
// of the core and hang on it. It is white first, then soot closes over it from
// the backs of its billows down into the folds, where it goes on burning. It is
// lit by its own core, so an arm in front stands black before the light, and it
// rises on a column of its own. It is marched through in the space of the place
// it struck, where a length of 1 is its `reach`.
const f=x=>Number(x).toFixed(3)
const plain={low:9,high:6,rise:.62,lift:.75,cool:1.15,char:1.9,lasts:3.6,cover:15,power:1,keeps:.62,quiet:0,dark:'vec3(.0065,.0055,.0065)',pale:'vec3(.050,.043,.044)',sky:'vec3(.62,.74,1.)',form:'vec3(1.)'}
const WIDE=1.62,TALL=1.86
const vertex=`
varying vec3 vAt,vEye;
varying float vDeep;
void main(){
  vAt=position;vDeep=-(modelViewMatrix*vec4(position,1.)).z;vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const paint=n=>depthSource+grit+heat+`
varying vec3 vAt,vEye;
varying float vDeep;
// Its age in seconds, how much of a beam still feeds it, its number, how much of it is there.
uniform vec4 uBlow;
// Seconds for which it has boiled, how white it flashes.
uniform vec2 uBoil;
${n.head??''}
const vec3 LOW=vec3(${f(-WIDE)},0.,${f(-WIDE)}),TOP=vec3(${f(WIDE)},${f(TALL)},${f(WIDE)});
float big,pit,tiny,wide1,high1,late;
vec3 core1,form1;
float hashed(vec2 p){p=fract(p*vec2(.1031,.1130)+uBlow.z*.0173);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.31);}
float join(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
// One arm: thrown out of the core, slower and slower, and pulled down again.
float arm(vec2 at,float y,float id,float steep,float far){
  float r1=hashed(vec2(id,steep*7.+1.)),r2=hashed(vec2(id+5.7,steep*3.+2.)),r3=hashed(vec2(id+2.3,steep+9.));
  float up=steep>.5?.62+.62*r1:.05+.34*r1,go=(far*(.62+.62*r2))*(1.-exp(-uBlow.x*(3.1+2.4*r3)));
  vec3 end=vec3(cos(up)*go,.06+sin(up)*go+(steep>.5?.16:.10)*high1-.055*uBlow.x*uBlow.x*(.5+r3),(r3-.5)*.10*go),from=vec3(0.,core1.y*.7,0.),p=vec3(at.x,y,at.y)-from,way=end-from;
  float h=clamp(dot(p,way)/dot(way,way),0.,1.);
  // Thin where it leaves, a heavy head at its end.
  float girth=mix(.115,.055+.105*r2,smoothstep(.15,.95,h))*(.35+.65*wide1)*(1.+.18*min(2.,uBlow.x))+.045*exp(-pow((h-.9)/.16,2.));
  return length(p-way*h)-girth;
}
float ring(vec3 q,float many,float steep,float far){
  float part=6.2832/many,a=atan(q.z,q.x)+uBlow.z*(1.+steep),k=floor(a/part+.5),r=length(q.xz),side=a-k*part,to=side<0.?-1.:1.;
  float turn=(hashed(vec2(mod(k,many),4.+steep))-.5)*part*.55,next=(hashed(vec2(mod(k+to,many),4.+steep))-.5)*part*.55;
  return min(arm(r*vec2(cos(side-turn),sin(side-turn)),q.y,mod(k,many),steep,far),arm(r*vec2(cos(side-to*part-next),sin(side-to*part-next)),q.y,mod(k+to,many),steep,far));
}
// Below zero inside. fine: 0 the great billows, 1 all of them.
float blow(vec3 q,float fine){
  float r=length(q.xz),t=uBlow.x,t1=uBoil.x;
  float d=length((q-core1)*vec3(1.,1.10,1.))-(.10+.29*wide1+.05*high1)*form1.x;
  // The column under it, and what rolls out over the ground.
  d=join(d,length(vec2(r,max(0.,q.y-core1.y)))-(.10+.10*wide1)*form1.y*(1.-.25*late),.14);
  float roll1=(.20+.62*wide1+.10*min(2.,t))*mix(1.,form1.z,.25),flat1=(q.y-.055)*1.25;
  d=join(d,length(vec2(r-roll1,flat1))-(.05+.055*wide1)*form1.z*(1.-.5*late),.13);
  d=join(d,ring(q,${f(n.low)},0.,.98),.085);
  d=join(d,ring(q,${f(n.high)},1.,1.10),.085);
  // It ends before its box does.
  float shut=smoothstep(.80,1.,max(length(q.xz)/${f(WIDE)},q.y/${f(TALL)}));
  d+=.7*shut*shut;
  if(d>.24)return (d-.17)*.86;
  // The billows are as big as what they sit on, they swell with it and roll up
  // and out of it all the time.
  float size=.55+.45*wide1;
  vec3 s=(q-core1*vec3(1.,.85,1.))/size*3.1+vec3(uBlow.z,-t1*.34,uBlow.z*.61);
  vec4 w=grit(s*.52+vec3(0.,-t1*.16,t1*.07));
  s+=(w.xyz-.5)*1.05;
  vec4 a=grit(s),b=grit(s*2.17+(a.yzw-.5)*.95+vec3(t1*.10,-t1*.42,0.));
  big=min(1.,abs(2.*a.x-1.)*1.75);pit=min(1.,abs(2.*b.x-1.)*1.75);tiny=.45;
  d-=.145*(big-.42)+.078*(pit-.42);
  if(fine>.5&&d<.10){
    vec4 c=grit(s*4.9+(b.yzw-.5)*1.15+vec3(0.,-t1*.75,t1*.2)),e=grit(s*11.3+(c.yzw-.5)*1.2);
    tiny=min(1.,abs(2.*c.x-1.)*1.75);
    d-=.036*(tiny-.42)+.017*(min(1.,abs(2.*e.x-1.)*1.75)-.42);
  }
  // Eaten from its thin places inwards, from the ground upwards.
  return d+late*(.10+.42*(a.z-.38)+.30*(b.y-.45)+.10*(1.-smoothstep(0.,.8,q.y)));
}
void main(){
  vec3 ray=vAt-vEye;float far=length(ray);vec3 d=ray/far;
  vec3 a=(LOW-vEye)/d,b=(TOP-vEye)/d,lo=min(a,b),hi=max(a,b);
  float from=max(max(lo.x,max(lo.y,lo.z)),0.),to=min(hi.x,min(hi.y,hi.z));
  if(uSoftDistance>0.)to=min(to,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far/vDeep);
  if(to<=from)discard;
  float t=uBlow.x,grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  form1=${n.form};wide1=1.-exp(-t*5.4);high1=1.-exp(-t*${f(n.lift)});late=smoothstep(${f(n.lasts*.42)},${f(n.lasts)},t);
  core1=vec3(.03*sin(uBlow.z*3.)*high1,.13+${f(n.rise)}*high1,.03*cos(uBlow.z*5.)*high1);
  // How hot it is, and how far the soot has closed. A beam keeps it open.
  // A second blow lights it up again and tears the soot open.
  float again=uBoil.y*smoothstep(.05,.2,t),hot=(1.+1.5*again)*(exp(-t*${f(n.cool)})*.95+.09*exp(-t*.30))*${f(n.power)}*(1.+.35*uBlow.y),shut=mix(1.18,.10,(1.-exp(-max(0.,t-.05)*${f(n.char)}))*(1.-${f(n.keeps)}*uBlow.y))+.85*again,flash=uBoil.y;
  vec3 light=vec3(0.);
  float veil=1.,x=from+.012*grain;
  // Old smoke is soft and needs no short steps, and no crumbs.
  float stride=1.+.55*smoothstep(.7,1.8,t)+1.5*late,crumbs=late<.55?1.:0.;
  const vec3 KEY=normalize(vec3(-.42,.82,.38));
  for(int i=0;i<STEPS;i++){
    vec3 q=vEye+d*x;
    float D=blow(q,crumbs),fold=big,small=pit,crumb=tiny,mass=smoothstep(.016+.10*late,-.030-.16*late,D),pace=max((.017+.010*float(i)/float(STEPS))*stride,D>0.?D*.70:.0);
    if(mass>.004){
      vec3 in1=core1*vec3(1.,.82,1.)-q;
      float l=length(in1),slope=clamp((blow(q+KEY*.026,0.)-D)/.026,-1.,1.),above=max(0.,-blow(q+KEY*.13,0.));
      float open=exp(-13.*max(0.,-blow(q+in1/(l+.02)*min(.10,l*.5),0.)))*exp(-5.*max(0.,-D));
      float top=fold*.52+small*.31+crumb*.17,crease=smoothstep(.04,.55,fold)*(.30+.70*smoothstep(0.,.45,small))*(.55+.45*crumb);
      // What was thrown far is the first to turn black.
      float soot=smoothstep(shut-.20,shut+.12,top+.34*(l-.35)*(1.-flash)-.18*smoothstep(.0,.05,-D-.03));
      soot=mix(soot,1.,late);
      float h=hot*(1.36-.80*l)*(1.12-.78*top)+.20*hot*(1.-soot)+.34*(.5-crumb)*hot;
      vec3 sky=${n.sky},smoke=mix(${n.dark},${n.pale},crease*(.35+.65*max(0.,slope)));
      float sun=max(0.,.22+.78*slope)*exp(-above*15.);
      vec3 lit=smoke*sky*(.10+1.55*sun+.30*smoothstep(0.,1.2,q.y));
      // The fire in the middle falls on every billow that can see it.
      // What is lit only a little stays black and does not turn brown.
      float lamp1=open*hot*5.2/(.10+3.6*l*l);
      lit+=(smoke+.006)*mix(body,glow,exp(-l*3.2))*lamp1${n.quiet?`*lamp1/(lamp1+${f(n.quiet)})`:''};
      // Coals in the deepest folds stay red for a long time.
      lit+=mix(deep,body,.45)*(1.-smoothstep(.0,.20,top))*exp(-t*.72)*(.30+.9*exp(-l*2.))*.85*(1.-late);
      vec3 fire=heated(h*1.12)*(.70+.75*(1.-crumb)*(1.-small));
      lit=mix(fire,lit,soot);
      lit+=mix(glow,vec3(1.),.6)*flash*3.4*exp(-l*2.2)*(1.-.92*soot);
      ${n.extra??''}
      float cut=1.-exp(-mass*pace*${f(n.cover*4.2)});
      light+=veil*cut*lit;veil*=1.-cut;
      if(veil<.015)break;
    }
    x+=pace;
    if(x>to)break;
  }
  // What is all but closed is closed: a moon would shine through it as a pale disc.
  if(veil<.035)veil=0.;
  float cover=(1.-veil)*uBlow.w;
  if(!(cover>=.004))discard;
  if(!(dot(light,vec3(1.))<4e3))light=vec3(0.);
  gl_FragColor=vec4(light*uBlow.w,cover);
}`
// `uniforms` holds deep, body and glow. Returns what one frame needs:
// (age, place, {reach, fed, boil, flash}) with the age in seconds, below zero for
// nothing. While a beam feeds it its age may stand still and only `boil` runs on.
export function createDetonation(group,{uniforms,detail,seed=1,look={}}){
  const n={...plain,...look},depth={value:null},projection={value:new Vector4()},soft={value:0},state=[0,0,seed%17+1,1],more=[0,0]
  const material=fxMaterial({vertex,fragment:paint(n),side:BackSide,transparent:true,depthWrite:false,premultipliedAlpha:true,defines:{STEPS:detail.pick(58,34,18)},
    blending:CustomBlending,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,
    uniforms:{...uniforms,uGrit:{value:gritTile()},uBlow:{value:state},uBoil:{value:more},uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=new Mesh(new BoxGeometry(WIDE*2,TALL,WIDE*2).translate(0,TALL/2,0),material)
  material.onBeforeRender=(renderer,scene,camera)=>{
    soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
    material.depthTest=!soft.value
  }
  mesh.name='Body of the blow';mesh.frustumCulled=false;mesh.renderOrder=5
  group.add(mesh)
  return (age,at,{reach=10,fed=0,boil=age,flash=Math.exp(-age*15)}={})=>{
    mesh.visible=age>0&&age<n.lasts
    if(!mesh.visible)return
    mesh.position.copy(at);mesh.scale.setScalar(reach)
    more[0]=boil;more[1]=flash;state[0]=age;state[1]=fed;state[3]=1-Math.max(0,(age-n.lasts*.86)/(n.lasts*.14))**2
  }
}
