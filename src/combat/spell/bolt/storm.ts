import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {dealt,layer,premultiplied} from '../table.js'

// A cloud that belongs to its element: ash with a fire inside, a bank of
// frozen fog, a turning lid of wind. It is dark until the discharge lights
// it from within.
const kinds={
  fire:'float crack=pow(max(0.,1.-abs(fine-.5)*3.2),9.);glow=mix(uBody,uEdge,crack)*crack*smoothstep(.5,.72,warp+.25*ember-.1)*1.7;lining=uBody*.4;',
  ice:'lining=mix(uBody,uEdge,.7)*.75;glow=uCore*step(.93,hash(floor(q*46.+sd)))*step(.86,ember+.3*sin(uTime*7.+sd))*.8;',
  wind:'float turn=noise(vec2(length(q)*9.-uTime*3.,atan(q.y,q.x)*2.+sd));dens*=.45+.9*turn;lining=mix(uBody,uEdge,turn)*.4;',
  light:'lining=(uBody*.7+uEdge*.55)*.95;',
  lunar:'lining=mix(uBody,uEdge,.6)*.6;',
  eclipse:'lining=vec3(0.);glow=uBody*pow(max(0.,1.-r*.2-abs(fine-.52)*4.),12.)*1.4;'
}
export function createStorm(group,tones,skin,slots,{compact=false}={}){
  const uniforms={uTime:{value:0},uSpot:{value:Array.from({length:slots},()=>new T.Vector4())},
    // How far it has gathered, the flash inside, how far it is gone, the size.
    uStorm:{value:Array.from({length:slots},()=>new T.Vector4())}}
  const material=fxMaterial({...premultiplied,uniforms:{...uniforms,...tones},fragmentChunks:['hash21_a','noise2d','fbm3'],
    vertex:`
      attribute vec4 aSeed;
      attribute float aSlot,aOrder;
      uniform float uTime;
      uniform vec4 uSpot[${slots}],uStorm[${slots}];
      varying vec2 q;
      varying float sd,made,flash,gone,deep,under;
      void main(){
        int k=int(aSlot);
        vec4 at=uSpot[k],s=uStorm[k];
        if(s.x<=0.||s.z>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        // It is wound together from far away and turns while it stands.
        float a=aOrder*2.39996*${compact?12:30}.+uTime*(${skin==='wind'?'1.6':'.35'}+.3*aSeed.x)+2.2*(1.-s.x);
        float far=sqrt(aOrder)*2.5*s.w*(1.+1.5*(1.-s.x));
        vec3 spot=at.xyz+vec3(cos(a)*far,.05+.95*(1.-aOrder)*s.w+.5*(aSeed.y-.5),sin(a)*far*.85);
        float size=(.95+.8*aSeed.z*aSeed.z)*s.w*(.5+.5*s.x);
        vec4 view=viewMatrix*vec4(spot,1.);
        float g=6.2832*aSeed.w+uTime*.12*(aSeed.x-.5);
        vec2 e=position.xy*vec2(1.35,1.)*size;
        view.xy+=mat2(cos(g*.2),sin(g*.2),-sin(g*.2),cos(g*.2))*e;
        q=position.xy;sd=aSeed.w*31.;made=s.x;flash=s.y*(.35+.9*fract(aSeed.x*7.+floor(uTime*17.)*.618));gone=s.z;
        deep=1.-aOrder;under=q.y;
        gl_Position=projectionMatrix*view;
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      uniform float uTime;
      varying vec2 q;
      varying float sd,made,flash,gone,deep,under;
      void main(){
        float r=length(q),warp=fbm(q*1.6+vec2(sd,uTime*.22)),fine=fbm(q*4.2+vec2(uTime*.3-sd,warp*2.));
        float dens=(1.-r*r)*1.15-(1.-(warp*.6+fine*.4))*.95-gone*1.1-.3*(1.-made);
        float ember=noise(q*3.+vec2(sd,uTime*.8));
        if(dens<=0.)discard;
        vec3 glow=vec3(0.),lining=vec3(0.);
        ${kinds[skin]}
        float a=smoothstep(0.,.34,dens);
        // Every puff is a ball with bumps on it, lit by its slope.
        vec2 bump=vec2(fbm(q*1.6+vec2(sd+.35,uTime*.22))-warp,fbm(q*1.6+vec2(sd,uTime*.22+.35))-warp);
        vec3 n=normalize(vec3(q*.8-bump*2.6,sqrt(max(.05,1.-r*r))));
        float top=clamp(dot(n,normalize(vec3(-.4,.8,.45))),0.,1.),low=clamp(dot(n,normalize(vec3(.1,-.85,.5))),0.,1.);
        vec3 c=uShade*(.07+.4*top*top)+lining*top*top*top*(.35+.65*(1.-smoothstep(.1,.6,dens)))+glow;
        c+=(uBody*.7+uEdge*.55)*flash*low*(.3+1.1*warp)*(.4+.9*deep)*1.7+uCore*pow(flash*low,3.)*deep*.35;
        gl_FragColor=vec4(c*a,a*.8);
      }`})
  layer(group,'Storm',dealt(new T.PlaneGeometry(2,2),compact?12:30,slots,59),material,4)
  return uniforms
}
