import {Vector3,Vector4} from 'three'
import {marched} from '../marched.js'
import {hides} from './hidden.js'

// Two shots that meet in the air: what is pressed out between them is thrown
// away as a disc across their way, what they bring along goes on as two cones,
// and all of it is one torn body. One half is fire, the other storm. It is
// white for a moment, then it cools into black smoke with light in its folds.
const paint=`
// Middle and size, the way of the fire and how old it is (0 to 1), seconds,
// number, how round, how small: a small one leaves torn wisps, never a ball.
uniform vec4 uHeart,uWay,uAge;
float big,pit,tiny,side;
float field(vec3 p,float fine){
  vec3 q=(p-uHeart.xyz)/uHeart.w;
  // Both halves are dragged on along their way: it ends as two torn manes, never as a ball.
  float old=uWay.w,z=dot(q,uWay.xyz);q-=uWay.xyz*z*(1.-1./(1.+2.1*old));z/=1.+2.1*old;
  float r=length(q-uWay.xyz*z),l=length(q)+1e-3,a=uAge.y;
  // Every number has rays of its own.
  vec3 way=q/l;
  vec4 ray=grit(way*1.25+a*3.1),ray2=grit(way*2.9+a*1.7);
  float spike=pow(max(0.,1.-abs(2.*ray.x-1.)*2.1),1.5)*.75+pow(max(0.,1.-abs(2.*ray2.x-1.)*2.4),1.6)*.35;
  // The disc is thrown out in tongues that bend to both sides: seen from its
  // edge it is a fan, not a bar.
  float bent=z+1.5*(ray.w-.5)*r+.7*(ray2.w-.5)*r*r;
  float disc=length(vec2(max(0.,r-.50-.62*spike),bent*(3.6-1.9*old)))-.070*smoothstep(1.3,.3,r)-.05*spike-.10*old+.46*smoothstep(.12,.58,old),cone=r-(.05+.20*ray2.z)*max(0.,1.25-abs(z))-.07*spike+.34*smoothstep(.08,.62,old),ball=l-(.20+.26*spike)*(1.-smoothstep(.02,.20,old))+.40*smoothstep(.08,.26,old);
  float d=join(join(ball,disc,.22),max(cone,abs(z)-1.15),.20);
  side=z;big=pit=tiny=.45;
  if(d>.34)return d*.62*uHeart.w;
  vec3 s=q*(1.+.18*old)-way*old*.55;
  vec4 g=grit(s*2.1+a),h=grit(s*5.1+(g.yzw-.5)*.55+a),e=vec4(.5);
  if(fine>.5){e=grit(s*12.4+(h.yzw-.5)*.6);e=mix(e,grit(s*27.+(e.yzw-.5)*.6),.38);}
  big=min(1.,abs(2.*g.x-1.)*1.75);pit=min(1.,abs(2.*h.x-1.)*1.75);tiny=min(1.,abs(2.*e.x-1.)*1.75);
  // Its rays are of fire or of storm, never something between.
  side+=.95*(g.y-.5)+.45*(h.z-.5)+1.7*(ray.y-.5)*smoothstep(.04,.45,r);
  return (d-(.22+.06*old)*(big-.44)-.17*(pit-.42)-(fine>.5?.10*(tiny-.4):0.)+old*(.05+1.9*max(0.,g.z*.55+h.y*.45-.36))+1.15*old*old*max(0.,.42+e.y-.6*g.w)+1.5*uAge.w*smoothstep(.10,.55,old)*max(0.,.5*g.w+.5*h.w-.45))*.55*uHeart.w;
}
void main(){
  vec3 d;vec2 way=through1(d);
  if(way.y<=way.x)discard;
  float R=uHeart.w,unit=R*.055,veil=1.,x=way.x+unit*dither(),old=uWay.w,young=exp(-old*11.);
  vec3 light=vec3(0.);
  for(int i=0;i<STEPS;i++){
    vec3 q=vEye+d*x;
    float D=field(q,1.),fold=big,small=pit,crumb=tiny,which=side,mass=smoothstep(.1*unit,-(.7+1.6*old*uAge.w)*unit,D),pace=D>0.?max(D*.9,unit*.35):unit*(.42+.5*float(i)/float(STEPS));
    if(mass>.004){
      vec3 in1=uHeart.xyz-q;float l=length(in1)/R;
      float slope=clamp((field(q+KEY*unit*.9,0.)-D)/(unit*.56),-1.,1.),shade=exp(-max(0.,-field(q+KEY*unit*2.6,0.))/unit*.9);
      float top=fold*.50+small*.31+crumb*.19,storm=smoothstep(-.045,.045,which),seam=exp(-abs(which)*13.)*(1.-old),deepIn=smoothstep(0.,-1.8*unit,D);
      float hot=1.30-1.42*top-1.05*old+.60*young+.35*exp(-l*2.6)+.20*deepIn;
      float soot=smoothstep(.18,.56,top+.95*old-.40-.25*deepIn-.6*young),crease=smoothstep(.05,.6,fold)*(.35+.65*small)*(.6+.4*crumb);
      // Against the night it is black: only an edge turned to the light is grey.
      vec3 smoke=mix(vec3(.0010,.0009,.0012),vec3(.030,.027,.031),crease*crease*pow(max(0.,slope),1.4))*(.12+1.5*shade*max(0.,.15+.85*slope));
      // The light sits in the creases of its smoke, the heaps before it stay black.
      float open1=pow(max(0.,1.-fold),1.5)*(.25+.75*(1.-small)),grain=.26+1.15*pow(max(0.,1.-crumb),1.3)*(1.-.45*small);
      vec3 flame=mix(heated(hot+.22*(open1-.4))*mix(vec3(1.,.66,.36),vec3(1.),young)*mix(1.,grain,smoothstep(.02,.20,old)),smoke+mix(body,glow,.12)*exp(-l*2.0)*(1.-old)*.55*open1*open1,soot);
      float beat=floor(uAge.x*17.),j=grit(q*(.24/unit)+vec3(beat*.37,0.,beat*.11)).x,thread=smoothstep(.055,.0,abs(j-.5))*smoothstep(.8,.25,fold)*(1.-old);
      float core1=smoothstep(.55,1.45,hot);
      vec3 volt=smoke*vec3(.80,1.,1.42)+(mix(deep2,body2,.6)*(.12+1.1*core1)*(1.-.7*fold))*(1.-soot*.75)+vec3(.62,.90,1.30)*(1.7*core1*core1*core1+1.8*thread)*mix(1.,grain,smoothstep(.02,.20,old))+mix(body2,glow2,.35)*exp(-l*2.0)*(1.-old)*.45*open1*open1;
      vec3 lit=mix(flame,volt,storm)+vec3(1.4,1.3,1.45)*seam*.8*young*young*(1.-.5*top)+vec3(1.5,1.42,1.5)*young*young*(.35*young+1.7*exp(-l*2.4));
      float cut=1.-exp(-mass*pace/unit*1.35*(1.-.8*old*old));
      light+=veil*cut*lit;veil*=1.-cut;
      if(veil<.02)break;
    }
    x+=pace;
    if(x>way.y)break;
  }
  float cover=(1.-veil)*mix(smoothstep(1.,.48,old),smoothstep(.95,.24,old),uAge.w);
  if(cover<.004)discard;
  gl_FragColor=vec4(light*cover/max(1e-4,1.-veil),cover);
}`
// hits: [{t, at: Vector3, way: Vector3, size, lasts}] in their order. Two bodies
// take turns, so one may still smoke while the next goes off.
export function bursts(group,{uniforms,detail,hits}){
  const pool=[0,1].map(k=>{
    const own={uHeart:{value:new Vector4()},uWay:{value:new Vector4()},uAge:{value:new Vector4()}},body=marched(group,{name:'Burst of the blow',order:5.6+k*.05,steps:detail.pick(44,28,16),uniforms,own,paint}),mesh=hides(body.mesh,uniforms,'vEye+normalize(vAt-vEye)*distance(vEye,uHeart.xyz)'),mine=hits.filter((_,i)=>i%2===k)
    return T=>{
      const h=mine.findLast(h=>T>=h.t),age=h?(T-h.t)/h.lasts:1
      mesh.visible=age<1
      if(age>=1)return
      const R=h.size*(.34+.66*(1-Math.exp(-age*h.lasts*7.5)))*(1+.55*age)
      own.uHeart.value.set(h.at.x,h.at.y+1.6*age*age*h.size*.12,h.at.z,R);own.uWay.value.set(h.way.x,h.way.y,h.way.z,age);own.uAge.value.set(T,h.t*1.7%9,0,1-Math.min(1,Math.max(0,(h.size-10)/14)))
      body.reset();body.reach(h.at,R*(1.75+1.5*age));body.fit()
    }
  })
  return T=>{for(const p of pool)p(T)}
}
export const wayOf=(from,to)=>new Vector3().copy(to).sub(from).normalize()
