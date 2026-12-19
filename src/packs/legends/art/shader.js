import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'

const common=`
  uniform float t,seed,uLook;
  uniform vec3 deep,mid,high;
  varying vec2 coord;
  varying vec4 paint;
  varying vec3 eye,n,modelPoint;
`
const vertex=common+`
  attribute vec4 ink;
  void main(){
    paint=ink;
    coord=uv;
    modelPoint=position;
    vec4 p=modelViewMatrix*vec4(position,1.);
    n=normalMatrix*normal;
    // The light ribbons remain camera facing even when the clock is paused.
    if(ink.w>0.){
      float size=ink.w*min(length(modelViewMatrix[0].xyz),
        min(length(modelViewMatrix[1].xyz),length(modelViewMatrix[2].xyz)));
      if(ink.z>.5)p.xy+=uv*size;
      else {
        vec3 axis=cross(mat3(modelViewMatrix)*normal,-p.xyz);
        p.xyz+=axis/max(.0001,length(axis))*size*uv.y;
      }
    }
    eye=-p.xyz;
    gl_Position=projectionMatrix*p;
  }
`
const palette=`
  vec3 grade(float x){
    return mix(mix(deep,mid,smoothstep(.0,.5,x)),high,smoothstep(.5,1.,x));
  }
`

const body=common+palette+`
  // Each impact fits within its own cell. A raised lip catches the key light
  // and a shaded, recessed wall runs underneath it.
  float crater(vec2 st){
    vec2 cell=floor(st);
    vec2 center=.32+.36*vec2(hash(cell),hash(cell+33.));
    vec2 q=fract(st)-center;
    float r=length(q)/(.13+.135*hash(cell-76.));
    float lip=1.-smoothstep(.0,.17,abs(r-1.));
    float bowl=1.-smoothstep(.68,.95,r);
    return lip*.44-bowl*(.26+dot(q,vec2(-1.,1.4)));
  }
  vec2 polar(float radius){
    float angle=6.2831853*coord.y;
    return vec2(cos(angle),sin(angle))*radius;
  }
  void main(){
    vec3 normalView=n/max(length(n),.0001);
    vec3 ray=normalize(eye);
    normalView*=sign(dot(ray,normalView));
    vec3 sun=normalize(vec3(-.44,.78,.47));
    float face=clamp(dot(ray,normalView),0.,1.);
    float rim=pow(1.-face,3.);
    float diffuse=max(0.,dot(normalView,sun));
    float spec=pow(max(0.,dot(normalView,normalize(ray+sun))),30.);
    float lit=.32+.67*diffuse+.14*normalView.y;
    if(uLook>2.5)lit=.31+.23*floor(diffuse*3.98);
    float style=paint.z;
    vec3 color=grade(paint.x);
    vec2 p=coord*vec2(4.,2.)+seed;
    if(style<.5){
      // One continuous gold seam follows the stone across triangle boundaries.
      vec3 stone=modelPoint*3.1+seed;
      vec2 uv=stone.xz+stone.y*vec2(.73,.38);
      float rock=fbm(uv+fbm(stone.xy*2.));
      float dust=noise(stone.xy*12.+stone.z*5.);
      float vein=abs(rock-.51+.034*(dust-.5));
      color*=lit*(.21+1.12*rock)*(.47+.89*dust);
      color+=grade(.77)*(.07*(1.-smoothstep(.02,.11,vein))+
        (1.-smoothstep(.004,.023,vein))*(.67+1.25*dust));
      color+=high*spec*smoothstep(.61,.85,rock)*.53;
    }else if(style<1.5){
      float vein=1.-smoothstep(.0,.045,abs(fbm(p*1.35)-.51));
      color*=lit*(.62+noise(p*2.3))+.74*rim+.17*vein;
      color+=high*(spec*1.1+.08*vein);
    }else if(style<2.5||style>10.5&&style<11.5){
      // Offset rows wrap around the spine, including the turns of the neck.
      bool koi=style>10.5;
      float row=coord.y*(koi?17.:19.);
      float x=fract(row)-.5;
      float mark=fract(coord.x*(koi?31.:68.)+.5*floor(row)+1.55*x*x);
      float edge=smoothstep(.74,.97,mark);
      if(koi){
        float stain=fbm(vec2(coord.x*8.+seed,3.8*cos(6.283*coord.y)));
        float lacquer=smoothstep(.47,.53,stain+.14*(.74-paint.x));
        color=grade(mix(.96,.46,lacquer));
        color*=1.-.56*smoothstep(.74,.81,stain);
      }
      color*=lit*(.74+.34*mark)+.41*rim;
      color+=high*(.62*spec+edge*(.052+.25*rim));
    }else if(style<3.5){
      vec2 globe=polar(cos(1.570796*coord.x));
      vec2 map=vec2(globe.x,paint.x*sin(1.570796*coord.x))+seed;
      float sea=fbm(map*2.96);
      float relief=.57*crater(map*2.7)+.42*crater(map*8.9)+.34*crater(map*31.);
      float albedo=.4+.53*smoothstep(.24,.74,sea)+.55*fbm(map*17.)+relief;
      float maria=smoothstep(.28,.61,fbm(map*4.55+sea*1.72));
      color=grade(.23+.32*sea+.22*maria+.39*relief)*(.12+.57*lit)*albedo;
      color*=.56+.51*maria+.17*noise(map*134.);
      color+=mid*.65*rim+high*(.11*rim+.04*spec);
    }else if(style<4.5){
      // The flame's internal stripes travel with the sweep rather than the eye.
      float curl=fbm(vec2(p.x*1.75-t*9.,p.y*2.+t*4.2));
      float heat=smoothstep(.33,.79,curl+.29*noise(p*7.9+curl*2.45));
      color=grade(mix(.07,.91,heat)*.76+.24*paint.x)*(.22+face*.46+heat*.56);
    }else if(style<5.5){
      // Cleaved lunar basalt, its fissures following a molten mantle.
      vec2 disk=polar(coord.x);
      float ore=fbm(disk*6.4+seed);
      float strata=coord.x+.092*ore;
      float core=1.-smoothstep(.17,.28,strata);
      float ring=1.-smoothstep(.0,.036,abs(strata-.73));
      float cracks=1.-smoothstep(.0,.023,abs(ore-.5));
      color=grade(.1+.29*ore)*(.16+lit*.58+noise(disk*73.)*.38);
      color+=grade(.74+.22*core)*(1.13*core+.75*ring+.45*cracks);
    }else if(style<6.5||style>11.5){
      vec2 water=polar(coord.x);
      float caustic=fbm(water*9.+t*3.);
      float foam=1.-smoothstep(.0,.08,abs(caustic-.52));
      color*=.24+.78*lit+.4*caustic;
      color+=high*(.06*rim+.05*foam+.82*spec);
      if(style>11.5){
        float bank=coord.x+.21*(fbm(modelPoint.xz*6.2)-.5);
        if(bank>.938)discard;
        color+=high*.31*foam*smoothstep(.72,.93,bank);
      }
    }else if(style<7.5){
      float rayLine=pow(.5+.5*cos(coord.y*50.),4.);
      color*=.34+.42*lit+.12*rayLine;
      color+=high*(.14*rayLine+.23*rim+.21*smoothstep(.83,1.,coord.x));
    }else if(style<8.5){
      vec2 fur=vec2(p.x-t*4.4,p.y*10.+2.*sin(p.x*3.1-t*6.));
      float silk=fbm(fur);
      color=grade(.07+.37*silk+.29*paint.x+.33*smoothstep(.68,.92,coord.x+.12*silk));
      color*=.14+.52*lit+.72*rim+.63*silk;
      color+=high*(.5*spec+.22*smoothstep(.58,.8,silk));
    }else if(style<9.5){
      // Narrow bands sampled at two different offsets suggest inclusions
      // under the surface. The exposed face catches a blue-white reflection.
      vec2 frost=modelPoint.xy+modelPoint.z*vec2(.72,.39);
      float cold=fbm(frost*3.+seed);
      vec2 layers=frost*vec2(4.3,1.35)+.14*cold+seed;
      float fissure=abs(fbm(layers+normalView.xy*.26)-.51);
      float stress=1.-smoothstep(.0,.012,abs(fbm(layers*2.+.17*cold)-.5));
      float split=1.-smoothstep(.0,.023,fissure);
      color*=.19+.57*lit+.29*cold+.69*rim;
      color+=high*(.082*stress+.27*split+.93*spec+.15*rim);
      color+=mid*.32*smoothstep(.49,.84,cold)*(.4+lit);
    }else{
      float twine=sin(6.283*(coord.x*43.-coord.y*3.));
      float fiber=noise(vec2(coord.x*36.,coord.y*97.));
      color*=.26+lit*(.43+.22*twine+.51*fiber)+.28*rim;
      color+=high*(.23*spec+.38*smoothstep(.96,1.,twine)*lit);
    }
    gl_FragColor=vec4(color*paint.y,1.);
  }
`

const light=common+palette+`
  void main(){
    float opacity;
    vec3 color=grade(paint.x);
    if(paint.z<.5){
      float a=clamp(1.-abs(coord.y),0.,1.);
      float core=pow(a,9.);
      opacity=.36*a*a+.64*core;
      color=mix(color,high,.26*core);
    }else{
      float r2=dot(coord,coord);
      float edge=1.-smoothstep(.58,1.,r2);
      opacity=(.25*exp(-5.3*r2)+.75*exp(-64.*r2))*edge;
      if(paint.z>1.5){
        vec2 ray=abs(coord);
        float spikes=exp(-92.*min(ray.x,ray.y))*exp(-4.3*max(ray.x,ray.y));
        opacity+=spikes*edge;
      }
    }
    if(opacity<.003)discard;
    gl_FragColor=vec4(color*paint.y,opacity);
  }
`

// Draw a soft broken edge within an octagon. Turbulent advection is local to
// each plume so the density keeps changing even in a still camera shot.
const smoke=common+palette+`
  void main(){
    vec2 p=coord;
    float r=dot(p,p);
    if(r>.99)discard;
    vec2 st=p*2.7+paint.z*27.+seed;
    st.y-=t*4.6;
    float eddy=fbm(st);
    float vapor=fbm(st*1.72+eddy*2.96+t*1.5);
    float falloff=1.-smoothstep(.0,.91,r+.44*(eddy-.5));
    float opacity=falloff*smoothstep(.15,.83,vapor+.24*(eddy-.5))*paint.y;
    if(opacity<.004)discard;
    vec3 color=grade(paint.x)*(.32+.66*vapor-.21*p.y);
    if(paint.z>3.){
      float fire=.62*eddy+.38*vapor-.31*p.y;
      color=grade(.07+.89*smoothstep(.24,.91,fire))*(.67+.55*fire);
      opacity*=smoothstep(.18,.58,fire);
    }
    gl_FragColor=vec4(color,clamp(opacity,0.,.93));
  }
`

export function dye(r,clouds){
  const [deep,mid,high]=r.colors
  const uniforms={
    t:{value:0},seed:{value:((r.seed??r.id??1)%4096)*.01},
    deep:{value:new T.Color(deep)},mid:{value:new T.Color(mid)},high:{value:new T.Color(high)}
  }
  const opts={uniforms,vertex,look:r.style,side:T.DoubleSide,forceSinglePass:true}
  const solid=fxMaterial({...opts,fragment:body,fragmentChunks:['hash21_b','noise2d','fbm3']})
  const glow=fxMaterial({...opts,fragment:light,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  glow.userData.softDistance=.046
  const vapor=clouds?fxMaterial({...opts,fragment:smoke,transparent:true,depthWrite:false,
    fragmentChunks:['hash21_b','noise2d','fbm3']}):null
  if(vapor)vapor.userData.softDistance=.17
  return {solid,glow,vapor,phase:uniforms.t}
}
