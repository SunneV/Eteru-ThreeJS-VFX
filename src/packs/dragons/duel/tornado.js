import {Group,Vector2,Vector3,Vector4} from 'three'
import {marched} from '../marched.js'
import {hiddenCode} from './hidden.js'
import {CLOUDS,vortexCode,vortexTable} from './vortex.js'
import {whirled} from './whirled.js'

// The storm that both of them stir up behind the lake: a funnel of vapour that
// hangs out of a slowly turning wall of cloud and drinks from the lake. It is
// not a body with a skin but thin and thick air: filaments that are drawn up
// along the ways the air itself takes, see vortex.js, faster the nearer they are
// to the core, inside of a torn veil, round a hollow that burns. At its foot
// boils a wreath of spray, above it the clouds are drawn down to it.
const TOP=84,REACH=84
const paint=vortexCode+hiddenCode.replace('uniform float uWhirlT;\n','').replace(/uWhirlT/g,'uT')+`
uniform vec4 uFlash;
uniform vec3 uTint;
// uStorm: how far it has come down, how hard it burns, how far it is torn.
// Who flies near it: place, and how far the air gives way.
uniform vec4 uGuest[2];
float fold(float x){return 1.-min(1.,abs(2.*x-1.)*1.6);}
// Round heaps with dark creases between them.
float heap(float x){return min(1.,abs(2.*x-1.)*1.8);}
// What one place in it is: rho how thick, threads how much of it is a filament,
// kind 0 funnel, 1 spray, 2 cloud. own: whose power it carries, from 0 to 1.
struct Air{float rho,threads,kind,own,u,deep;};
// Where all filaments of one size lie: they stand along the way of the air and
// run up it, so nothing turns like a painted screw.
vec4 strands(float a,float u,float y,float turns,float wide,float run,float lift,float off){
  float w=a+turns*7.4*(1.-exp(-y/34.))+turns*.55*log(.3+u);
  return grit(vec3(vec2(cos(w),sin(w))*wide*(.45+.75*u),y*run-uT*lift)+off);
}
float bend(float x){return x*x*(3.-2.*x);}
Air airOf(vec3 p,float fine){
  Air air=Air(0.,0.,0.,.5,9.,0.);
  vec2 c=p.xz-uFoot-rope(p.y);
  float y=p.y,r=length(c)+1e-3,g=girth(y)*(1.+.9*uStorm.z),a=atan(c.y,c.x);
  // The funnel grows down out of the clouds as a pointed finger, the lake rises
  // to meet it.
  float tip=${CLOUDS}.*(1.-uStorm.x*1.45),from1=smoothstep(tip-1.,tip+30.,y),rise=34.*smoothstep(.36,.80,uStorm.x),low1=smoothstep(rise,rise*.15,y)*step(.5,rise)*.8,there=max(from1,low1);
  g*=.16+.84*sqrt(there);
  float u=r/g;air.u=u;
  // Above: the wall of cloud, below: the spray.
  float wallR=56.,near2=step(44.,y),skirt=15.*smoothstep(.40,.95,uStorm.x)*step(y,30.);
  bool deck=y>34.&&r<wallR+22.,wet=skirt>1.&&y<skirt*1.25&&r<44.;
  if(u>2.6&&!deck&&!wet)return air;
  vec4 A=strands(a,u,y,1.,1.25,.030,.95,0.),B=strands(a+.5*(A.z-.5),u,y,1.25,3.1,.075,2.35,3.+.5*A.y),C=vec4(.5);
  if(fine>.5)C=mix(strands(a+.24*(B.z-.5),u,y,1.55,7.4,.19,5.6,7.+.8*B.y),strands(a+.16*(B.w-.5),u,y,1.7,16.,.42,10.,11.+B.z),.42);
  // Drawn out thin below, in heaps where it opens under the clouds.
  float wide1=smoothstep(26.,62.,y),big=mix(fold(A.x),heap(A.x),wide1*.75),mid=mix(fold(B.x),heap(B.x),wide1*.8),thin1=mix(fold(C.x),heap(C.x),wide1*.5);
  air.threads=.44*big+.34*mid+.22*thin1;
  air.own=.55*A.w+.45*grit(vec3(cos(a-uT*.5)*.8*u,sin(a-uT*.5)*.8*u,y*.021-uT*.35)).y;
  if(there>.01&&u<2.6){
    // Its outline is torn, its middle is hollow, round it hangs a thin veil.
    float edge=.98+.55*(A.y-.5)+.34*(B.y-.5)+.16*(C.y-.5),wall=smoothstep(edge+.16,edge-.30,u)*mix(.30,1.,smoothstep(.18,.78,u)),veil=exp(-2.1*max(0.,u-edge*.9))*smoothstep(.36,.80,air.threads+.10*(B.w-.5))*smoothstep(2.6,1.7,u);
    air.rho=there*(wall*(.34+2.4*air.threads*air.threads)+.46*veil)*mix(1.12,.80,wide1);
    air.rho*=1.-uStorm.z*smoothstep(.15,.75,.6*A.z+.4*B.z+.4*uStorm.z);
    air.deep=smoothstep(1.,.35,u);
  }
  if(wet){
    // The wreath: water that is drawn in low, is thrown up in a ring and rolls
    // out over itself. It thins out before it falls back.
    float spin=a+uT*.9+1.9*log(r*.12+.4),k=r/9.;
    vec3 roll1=vec3(cos(spin)*r,sin(spin)*r,0.)*.085+vec3(0.,0.,y*.115-uT*1.45+r*.05)*1.25;
    vec4 s=grit(roll1),t=grit(roll1*2.4+(s.yzw-.5)*1.2-vec3(0.,0.,uT*.9)),e=fine>.5?grit(roll1*6.1+(t.yzw-.5)*1.5-vec3(0.,0.,uT*2.)):vec4(.5);
    // Near the funnel it is drawn up in streaks, only outside it rolls.
    float run=smoothstep(3.0,.9,k)*smoothstep(.5,6.,y);vec4 pulled=grit(vec3(vec2(cos(spin+y*.05),sin(spin+y*.05))*r*.46,y*.040-uT*2.4)),wisp=fine>.5?grit(vec3(vec2(cos(spin+y*.06),sin(spin+y*.06))*r*1.25,y*.085-uT*4.1)+pulled.yzw*.3):vec4(.5);
    float gust=mix(.40*heap(s.x)+.34*heap(t.x)+.26*heap(e.x),.12+.55*smoothstep(.34,.70,pulled.x)+.42*smoothstep(.40,.72,wisp.x)-.10,run),high=skirt*(.08+.92/(1.+pow(max(0.,k-.75),2.)*1.35))*(.25+1.75*s.y*s.y+.5*t.y),ring=smoothstep(.30,.95,k)*smoothstep(3.4,1.3,k);
    float w=smoothstep(high,high*.25,y+high*.55*(.5-gust))*ring*smoothstep(.36,.66,gust+.18*smoothstep(high,0.,y))*mix(1.5,.85,run);
    if(w>air.rho*.6){air.kind=w/(w+air.rho);air.threads=mix(air.threads,gust,air.kind);}
    air.rho=max(air.rho,w)+.35*min(air.rho,w);
  }
  if(deck){
    // Great billows that are wound into the funnel, heavy bags under them.
    float spin=a+uT*.22+26./(r+9.);
    vec3 q=vec3(cos(spin)*r,y*1.25,sin(spin)*r)*.042+vec3(0.,uT*.02,0.);
    vec4 s=grit(q),t=grit(q*2.3+(s.yzw-.5)*1.1),e=fine>.5?mix(grit(q*5.6+(t.yzw-.5)*1.3),grit(q*13.+(t.wzy-.5)*1.7),.38):vec4(.5);
    float lump=.40*s.x+.36*heap(t.x)+.24*heap(e.x),bottom=66.+.10*r-26.*exp(-r/17.)-11.*s.z*s.z,w=smoothstep(.40,.49,lump+.16*smoothstep(bottom,bottom+14.,y))*smoothstep(bottom-2.5,bottom+5.,y)*smoothstep(wallR+18.,wallR*.4,r+26.*(s.w-.5))*smoothstep(80.,62.,r);
    w*=2.2*smoothstep(.02,.35,uStorm.x)*(1.-uStorm.z);
    if(w>air.rho*.6){air.kind=mix(air.kind,2.,w/(w+air.rho));air.threads=mix(air.threads,lump,w/(w+air.rho));}
    air.rho=max(air.rho,w);
  }
  // Whoever flies through it parts it.
  for(int i=0;i<2;i++)if(uGuest[i].w>.1){vec3 l=(p-uGuest[i].xyz)/uGuest[i].w;air.rho*=1.-.94*exp(-dot(l,l)*dot(l,l)*.6);}
  air.rho*=smoothstep(${TOP}.,75.,y)*smoothstep(0.,1.2,y);
  return air;
}
// How far it is to the nearest place that can hold any of it.
float clear1(vec3 p){
  float r=length(p.xz-uFoot-rope(p.y)),y=p.y,most=girth(y)*(1.+.9*uStorm.z)*2.6;
  if(y<34.)most=max(most,44.);
  float up=max(0.,34.-y),over=max(0.,r-most);
  return y>=34.?max(0.,r-78.):min(over,up+.6);
}
void main(){
  vec3 d;vec2 way=through1(d);
  if(way.y<=way.x)discard;
  // Who flies before it is not lost in its haze, who flies behind it is.
  float before1=uGuest[0].w>.1?1.-smoothstep(.0,.35,behindWhirl(vEye,uGuest[0].xyz)):0.;
  float grain=dither(),veil=1.,x=way.x+.7*grain,far=.35;
  vec3 light=vec3(0.),fire=mix(body,glow,.30),volt=mix(body2,glow2,.35);
  for(int i=0;i<STEPS;i++){
    if(x>way.y||veil<.03)break;
    vec3 q=vEye+d*x;
    float gap=clear1(q);
    if(gap>.5){x+=gap*.9+.4;continue;}
    float size=girth(q.y),pace=mix(size*.105,1.9,smoothstep(1.,2.4,length(q.xz-uFoot-rope(q.y))/size))*(1.+.9*float(i)/float(STEPS))*PACE;
    // The step that lands in it is taken from inside of it, not before it.
    Air air=airOf(q,1.);
    if(before1>.01){vec3 g=uGuest[0].xyz-vEye;float to=dot(g,d),off=length(g-d*to)/(uGuest[0].w*.66);air.rho*=1.-.95*before1*exp(-off*off*1.4)*smoothstep(to+uGuest[0].w,to+uGuest[0].w*.3,x);}
    // The clouds make way for the lens.
    air.rho*=mix(1.,smoothstep(5.,34.,x),max(0.,air.kind-1.));
    if(air.rho>.012){
      vec2 c=q.xz-uFoot-rope(q.y);
      float r=length(c),y=q.y,top=air.threads,spray=air.kind>1.?2.-air.kind:air.kind,cloudy=max(0.,air.kind-1.);
      // The light of the moon goes through the round of the funnel, the folds of
      // its filaments shade each other.
      float near=mix(max(.9,size*.16),5.5,cloudy),there=airOf(q+KEY*near,0.).rho,slope=clamp((air.rho-there)*1.25+.5,0.,1.);
      vec2 k2=KEY.xz;float b=dot(c,k2),in2=b*b-dot(k2,k2)*(r*r-size*size),chord=in2>0.?max(0.,-b+sqrt(in2))/dot(k2,k2):0.,shade=exp(-chord/size*mix(1.05,.35,spray))*mix(1.,.55,cloudy);
      float lit=pow((.10+.90*slope)*(.14+.86*shade),1.25)*1.45,dark1=mix(.42,1.,smoothstep(.10,.75,top));
      vec3 vapour=mix(vec3(.012,.015,.022),vec3(.185,.215,.275),lit*dark1);
      vapour=mix(vapour,mix(vec3(.030,.037,.050),vec3(.300,.350,.420),lit*(.10+1.05*top)*(.35+.65*smoothstep(-2.,14.,y))),spray);
      // A heap of cloud is bright where the moon reaches it, its creases and its
      // belly are nearly black.
      vapour=mix(vapour,mix(vec3(.0050,.0062,.0100),vec3(.112,.132,.180),exp(-1.5*there)*smoothstep(.26,.74,top)*(.30+.70*smoothstep(38.,74.,y))),cloudy);
      // Fire climbs in it from below, the storm hangs down into it from above:
      // threads of both, 1 to 1.618, the rest is vapour.
      float heat1=smoothstep(.50,.36,air.own+.0026*y-.10*(1.-smoothstep(0.,18.,y)))*(1.-cloudy),cold1=smoothstep(.50,.63,air.own+.0022*(y-20.))*(1.-spray*.6);
      // The spray is water: it only holds the light of what burns above it.
      float hot=(.18+1.35*top*top+.35*air.deep)*heat1*(1.-.93*spray)*uStorm.y;
      vec3 flame=heated(.10+1.05*hot)*smoothstep(.10,.45,hot)*1.35;
      // Current runs along the filaments; in the clouds only its light is seen.
      float beat=floor(uT*15.),jump=air.u<2.6?strands(atan(c.y,c.x),air.u,y,1.35,2.3,.085,0.,beat*.37).x:.0,where=grit(q*.040+beat*.19).y,thread=smoothstep(.022,.0,abs(jump-.5))*smoothstep(.46,.66,where)*(1.-cloudy);
      vec3 spark=(volt*(.08+.55*top*top)*(1.+1.2*air.deep)+vec3(.62,.90,1.30)*thread*2.6)*cold1*uStorm.y*mix(1.,.10,cloudy)+vapour*volt*cloudy*uStorm.y*3.*smoothstep(.60,.80,where);
      vec3 col=vapour*(1.-.75*smoothstep(.15,.6,hot))+flame+spark;
      // What burns in the hollow lights it from the inside, and the spray at its foot.
      float in3=exp(-1.6*air.u*air.u)*(1.-cloudy);
      col+=(fire*smoothstep(58.,6.,y)*1.25+volt*smoothstep(14.,60.,y)*.75)*in3*uStorm.y*(.4+top);
      col+=vapour*(fire*3.4*(1.-.62*spray)*smoothstep(40.,0.,y)+volt*2.0*smoothstep(26.,64.,y))*uStorm.y/(1.+pow(r/(size*1.25),2.));
      vec3 l=uFlash.xyz-q;float l2=dot(l,l),shine=min(5.,9.*uFlash.w/(40.+l2));
      col+=vapour*uTint*shine*(.35+1.5*slope);
      float cut=1.-exp(-air.rho*pace*mix(3.4/size,.17,max(spray,cloudy)));
      light+=veil*cut*col;veil*=1.-cut;
    }
    x+=pace;
  }
  float cover=1.-veil;
  if(cover<.004)discard;
  gl_FragColor=vec4(light,cover);
}`
// (T, {down, burns, torn, guests}): 0 to 1 how far it has come down, burns and
// is torn apart, and the places of those that fly near it. at: [x, z] of its foot.
export function tornado(group,{roll,uniforms,detail,at}){
  const guests=[new Vector4(),new Vector4()],root=new Group(),own={uWays:{value:vortexTable()},uStorm:uniforms.uStorm??{value:new Vector4()},uFoot:{value:new Vector2(...at)},uGuest:{value:guests}},state=own.uStorm.value
  const {mesh,reset,span,fit}=marched(root,{name:'Tornado of fire and storm',order:2.1,steps:detail.pick(78,46,24),uniforms,own,paint}),low=new Vector3(at[0]-REACH,0,at[1]-REACH),high=new Vector3(at[0]+REACH,TOP,at[1]+REACH)
  mesh.material.defines.PACE=detail.pick('1.','1.5','2.4')
  root.name='The whirl';group.add(root)
  whirled(root,{roll,uniforms:{...uniforms,...own},detail})
  return ({down,burns=1,torn=0,near=[]})=>{
    root.visible=down>.02&&torn<.98
    state.set(down,burns,torn,0)
    if(!root.visible)return
    guests.forEach((g,i)=>{const p=near[i];if(p)g.set(p.x,p.y,p.z,p.w);else g.set(0,0,0,0)})
    reset();span(low,high);fit()
  }
}
