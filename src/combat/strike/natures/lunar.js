import {crater} from '../../../core/matter/grit.js'
import {moonGround} from '../../spell/moonlit.js'

// The moon pulls. Everything it hits loses its weight: stones hang in the air,
// crescents open like phases, the wave of dust runs out and comes back.
export const lunar={
  // The light goes out slowly before the hit, as clouds cover the moon.
  picture:{dip:.5,early:.5,bloom:.3,blur:.45,impact:.3},
  // For a moment the moon itself lies there. Then it breaks from inside.
  dome:{grain:1.7,shell:true,tear:1.1,own:crater+moonGround,look:`
        vec2 plate=broken(n*1.9+(a2.xyz-.5)*.55+(a3.xyz-.5)*.22+seed);
        vec3 e1=vec3(.03,0.,0.),g=n*1.15;
        float h=ground(g);
        vec3 slope=vec3(ground(g+e1.xyy)-h,ground(g+e1.yxy)-h,ground(g+e1.yyx)-h)/.03*.34;
        vec3 rough=normalize(n-(slope-n*dot(slope,n)));
        float lit=max(0.,dot(rough,normalize(vec3(-.55,.7,.35)-way*.4))),seas=smoothstep(.42,.6,grit(g*1.1+seed).x*.7+grit(g*2.6).y*.3);
        vec3 stone1=mix(vec3(.2,.21,.25),vec3(.92,.93,.97),seas)*(.65+.5*fine)*mix(uEdge,uCore,.7);
        float crack=exp(-plate.x*mix(70.,16.,tear))*smoothstep(.06,.16,t)*(.3+a1.w);
        light=stone1*(lit*1.15+.05)+uBody*rim*.35+mix(uEdge,uCore,.6)*crack*1.9*power;
        light+=uCore*exp(-t*16.)*.8+uEdge*state2*.12;
        alpha=smoothstep(0.,.16,face);light*=alpha;
        eaten=.15+.85*plate.y;`},
  spikes:{count:34,segments:16,last:'(.75+.6*r.z)',
    place:`
      vec3 place(float y){
        // A thin moon that drifts away from the hit and turns slowly.
        vec3 n=normalize(g_dir*.5+(g_dice.yzx-.5)*1.4+vec3(.001,.3,0.));
        vec3 e1=normalize(cross(n,vec3(.31,.2,.93))),e2=cross(n,e1);
        float a=g_dice.w*6.2832+(y-.5)*(2.1+1.5*g_dice.y)+g_t*(g_dice.x-.5)*2.4;
        float ring=g_size*(.17+.2*g_dice.y)*(.55+.45*burst(g_t,16.));
        vec3 at=g_point+g_dir*g_size*(.62*burst(g_t,8.)+.1*g_t)+(e1*cos(a)+e2*sin(a))*ring;
        at.y=max(.04,at.y+g_size*.12*g_t);
        return at;
      }`,
    girth:'g_size*(.022+.024*g_dice.y)*(.35+.65*sin(3.1416*min(1.,g_life*1.02+.08)))',
    fragment:`
      float outline(float x){return pow(max(0.,sin(3.1416*p.y)),1.1)-abs(x);}
      vec4 paint(vec3 mask,float inside,float eaten,float hot){
        // Lit from one side, as the moon is, with seas in the shaded part.
        float side=p.x*.5+.5,seas=smoothstep(.35,.7,noise(vec2(p.x*2.+roll.x*13.,p.y*9.+roll.y*7.)));
        float lit=smoothstep(.25,.95,side)*(1.-.4*seas),rim=exp(-max(0.,inside)*12.)*step(0.,p.x);
        float gone=smoothstep(.55,1.,life)*1.1,keep=smoothstep(gone-.06,gone+.05,eaten);
        vec3 col=mix(uBody*.45,uEdge,lit)*(.35+.8*lit)+uCore*(rim*1.35+hot*.7*lit);
        float body=mask.g*keep;
        return vec4(col*body,body*(.55+.35*lit));
      }`},
  // Spray that the moon lifts, holds and takes back.
  plume:{tall:.7,rise:.65,sink:.55,roll:2.1,cool:2.6,dark:'vec3(.007,.011,.034)',pale:'mix(vec3(.034,.05,.115),uCore,.03)',power:1.5,lamp:1.3,cover:1.15,puffs:6,cap:.5},
  crown:{shift:23.3,rise:.5,tide:1,dust:'mix(uShade*.35+uBody*.2,mix(uEdge,uCore,.35),.15+.75*edge)',cover:.72},
  rubble:{count:80,gravity:2.1},
  embers:{count:190,path:`
    vec3 path(vec3 from,vec3 v,float t,float drag,vec4 r){
      vec3 at=from+v*(1.-exp(-drag*1.3*t))/(drag*1.3);
      at.y+=.5*t-.55*t*t;
      return at;
    }`},
  scar:{mark:`
    // Old craters come up in silver, then the light drains towards the middle.
    vec4 mark(vec2 q,vec2 at,float r,float a,float limit,float grain,float torn){
      float inside=1.-smoothstep(limit*.72,limit*1.05,r+.1*(torn-.5)),bowls=0.,floor1=0.;
      vec2 s=at*.62+seedOf;
      float w=1.;
      for(int i=0;i<3;i++){
        vec2 cell=floor(s),f=fract(s)-.5;
        float h=hash(cell+float(i)*17.),big=.16+.26*h;
        vec2 off=(vec2(hash(cell+3.1),hash(cell+7.7))-.5)*(.9-2.*big)*.8;
        float d=length(f-off)+.03*(noise(at*4.)-.5);
        // The rim is bright only where the light falls on it.
        float sun=dot(normalize(f-off+.0001),vec2(.8,.6))*.5+.5;
        bowls=max(bowls,exp(-abs(d-big)*(34.-8.*float(i)))*(.15+.85*sun)*w*step(.25,h));
        floor1+=smoothstep(big,big*.5,d)*.3*w;
        s=s*1.9+5.3;w*=.75;
      }
      float drain=smoothstep(-.15,.25,limit*(1.08-.27*age)-r+.15*(grain-.5));
      float wave=pow(noise(vec2(r*9.+age*2.6+torn*2.2,seedOf)),4.)*exp(-age*1.4);
      vec3 light=mix(uBody,uEdge,bowls)*(bowls*(.35+1.7*exp(-age*2.4))+wave*1.6)*inside*drain;
      light+=uCore*bowls*inside*drain*exp(-age*3.2)*1.1+uBody*.1*inside*drain;
      return vec4(light,inside*(.52+.3*floor1));
    }`},
  flash:{look:`
    vec3 look(vec2 p,float r,float a,float star,float fine){
      // The disc of the moon, covered from one side within a few frames.
      float turn=seed;
      vec2 q=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;
      float size=.2+.13*(1.-exp(-age*14.));
      float d=length(q)/size,seas=noise(q*9./size*.6+seed)*.6+noise(q*21./size*.6-seed)*.4;
      float disc=smoothstep(1.,.965,d),shade=smoothstep(.86,1.16,length(q/size-vec2(2.2-8.4*min(age,.24),0.))+.1*(seas-.5));
      float on=exp(-age*8.);
      float limb=sqrt(max(0.,1.-d*d));
      vec3 light=mix(uEdge,uCore,.75*seas+.2)*disc*shade*on*(.5+.6*smoothstep(.36,.6,seas))*(.3+.8*limb)*1.35;
      return light+uBody*exp(-r*3.6)*on*.5+uCore*exp(-abs(p.y)*200.)*exp(-abs(p.x)*3.)*exp(-age*18.);
    }`}
}
