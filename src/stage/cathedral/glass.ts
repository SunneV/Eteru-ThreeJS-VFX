import * as T from 'three'
import {noise3} from '../../core/formKit/glsl.js'

export const BREAKS=4
// Leaded glass with the moon behind it. uv runs over the pane. A pane that a
// hit has broken is gone and shows the night.
const shared=`
uniform float time;uniform vec4 breaks[BREAKS];uniform float shine;
varying vec2 vPane;varying vec3 vPlace;varying float vSelf;
const vec3 NIGHT=vec3(.030,.062,.15),SEA=vec3(.06,.26,.62),SKY=vec3(.30,.62,.98),RUBY=vec3(.80,.055,.075),GOLD=vec3(1.,.60,.16),JADE=vec3(.05,.50,.36),PEARL=vec3(.86,.94,1.);
vec3 hue(float k){return k<.36?SEA:k<.60?SKY:k<.74?NIGHT*2.:k<.85?RUBY:k<.94?GOLD:JADE;}
// Lead between irregular cells: distance to the border, id of the cell.
vec2 cells(vec2 p,float seed){
  vec2 base=floor(p);float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 c=base+vec2(float(x),float(y));
    float d=length(c+.18+.64*cellular3(vec3(c,seed)).xy-p);
    if(d<a){b=a;a=d;id=cellular(vec3(c,seed+5.));}else b=min(b,d);
  }
  return vec2(b-a,id);
}
bool gone(vec3 at,float id){
  for(int i=0;i<BREAKS;i++){vec4 b=breaks[i];if(b.w>0.&&distance(at,b.xyz)<b.w*(.55+.75*id))return true;}
  return false;
}
`
const lancet=`
vec4 glass(){
  // Three lights under one arch with a round head.
  vec2 p=vec2((vPane.x-.5)*7.4,vPane.y*13.6);
  float light=floor(clamp((p.x+3.7)/2.4667,0.,2.999)),x=p.x+3.7-(light+.5)*2.4667,top=9.0+(light==1.?.7:0.);
  float lead,id,figure=0.;vec3 c;
  vec2 q;
  if(p.y<top-.2){
    // Medallions down the light, small panes between them.
    float k=floor(p.y/2.55),y=p.y-(k+.5)*2.55,r=length(vec2(x,y))/1.02;
    if(r<1.){
      float a=atan(y,x),n=mod(k+light,2.)<.5?8.:6.,ray=abs(fract(a/6.2832*n+.5)-.5)/n*6.2832*r;
      float petal=abs(r-.62-.12*cos(a*n)),inner=abs(r-.27);
      lead=min(min(petal,inner),min(1.-r,r>.27?ray:9.));
      id=r<.27?.90:r<.62+.12*cos(a*n)?fract(k*.37+light*.21+.70):fract(k*.61+light*.33+.12);
      c=hue(id);
      figure=smoothstep(.5,.0,abs(r-.45));
    }else{
      vec2 w=cells(vec2(x,p.y)*1.75+light*7.,2.);
      lead=min(w.x*.45,(r-1.)*.9);id=w.y;c=hue(fract(id*.62));
    }
    float side=1.2333-.16-abs(x);
    lead=min(lead,side);
    if(side<.0){c=GOLD*.7;lead=min(-side,.16);id=fract(p.y*.5);lead=min(lead,abs(fract(p.y*1.9)-.5)*.5);}
  }else{
    q=p-vec2(0.,10.9);
    float r=length(q)/1.75,a=atan(q.y,q.x),n=6.,lobes=.56+.30*abs(cos(a*n*.5));
    if(r<1.){
      lead=min(abs(r-lobes),min(1.-r,abs(r-.2)));
      if(r>.2&&r<lobes)lead=min(lead,abs(sin(a*n*.5))*r*.3);
      id=r<.2?.95:r<lobes?.80:.2;c=r<.2?PEARL:r<lobes?RUBY*1.1:SEA;
      figure=1.-r;
    }else{vec2 w=cells(p*1.4,6.);lead=min(w.x*.5,(r-1.)*1.7);id=w.y;c=hue(fract(id*.55));}
  }
  return vec4(c*(1.+.5*figure),0.)+vec4(0.,0.,0.,lead+floor(id*99.)*10.);
}
`
const rose=`
vec4 glass(){
  vec2 p=(vPane-.5)*2.;float r=length(p),a=atan(p.y,p.x)/6.2832,lead,id;vec3 c;
  if(r>1.)discard;
  if(r<.16){
    float s=abs(fract(a*8.+.5)-.5)/8.*6.2832*r;
    lead=min(.16-r,r>.07?s:abs(r-.07));id=r<.07?.9:.75;c=r<.07?PEARL*1.2:GOLD;
  }else if(r<.60){
    // Twelve petals with a rounded end, two leaves in each.
    float k=floor(a*12.+.5),b=(a-k/12.)*6.2832*r,w=.118*smoothstep(.12,.42,r)*sqrt(max(0.,1.-smoothstep(.45,.60,r)));
    float in1=w-abs(b);
    if(in1>0.){vec2 z=cells(vec2(b*9.+k*5.,r*13.),3.);lead=min(min(in1,abs(b)+.004),min(abs(r-.34),z.x*.05));id=fract(k*.5)*.5+.2*step(.34,r)+.1*z.y;c=mix(r<.34?RUBY:SEA,SKY,smoothstep(.34,.58,r));c=mod(k,2.)<.5?c:mix(c,GOLD,.55);}
    else{vec2 z=cells(p*13.,1.);lead=min(-in1,z.x*.06);id=z.y;c=mix(NIGHT*2.4,SEA,z.y);}
  }else if(r<.80){
    float k=floor(a*24.+.5),b=(a-k/24.)*6.2832*r,y=r-.70,d=length(vec2(b,y))/.082;
    if(d<1.){float s=atan(y,b),t=.55+.2*cos(s*4.);lead=min(1.-d,abs(d-t))*.08;id=fract(k*.27);c=d<t?(mod(k,3.)<.5?RUBY:mod(k,3.)<1.5?GOLD:SKY):SEA;}
    else{lead=(d-1.)*.08;id=fract(k*.71);c=SEA*.75;}
  }else{
    float k=floor(a*48.),f=fract(a*48.);
    lead=min(min(f,1.-f)/48.*6.2832*r,min(r-.80,.985-r));id=fract(k*.379);c=mod(k,4.)<.5?RUBY:mod(k,2.)<.5?GOLD:SEA;
  }
  return vec4(c,lead*6.+floor(id*99.)*10.);
}
`
export function glassMaterial(kind,{time,breaks}){
  const round=kind.startsWith('rose')
  const material=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false})
  const uniforms={time,breaks,shine:{value:1}}
  material.defines={OCTAVES:2,BREAKS}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader='varying vec2 vPane;varying vec3 vPlace;varying float vSelf;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vPane=uv;vSelf=0.;
      vec4 seated=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        seated=instanceMatrix*seated;vSelf=float(gl_InstanceID);
      #endif
      vPlace=(modelMatrix*seated).xyz;`)
    shader.fragmentShader=noise3+shared+(round?rose:lancet)+shader.fragmentShader.replace('#include <color_fragment>',`
      vec4 g=glass();
      float id=floor(g.w/10.)/99.,lead=mod(g.w,10.);
      if(gone(floor(vPlace*3.+.5)/3.,cellular(vec3(floor(vPane*vec2(17.,31.)),id*9.+vSelf))))discard;
      float w=fwidth(lead)+1e-4,line=smoothstep(.022-w,.050+w,lead);
      // Old glass: streaks, bubbles and a moon that passes slowly behind it.
      float streak=.72+.56*strata(vec3(vPane*vec2(38.,13.)+id*20.,vSelf)),moon=.62+.55*smoothstep(1.1,.1,distance(vPane,vec2(.45+.1*sin(time*.05),.62)));
      diffuseColor.rgb=g.rgb*streak*moon*line*(.75+.5*cellular(vec3(id*50.,vSelf,2.)))*shine*${round?'1.55':'1.'}+NIGHT*.08;
      `)
  }
  material.customProgramCacheKey=()=>'cathedral-glass-'+kind
  return material
}

// What lies outside: a night with stars and one moon.
export function nightMaterial(moonDirection){
  const material=new T.MeshBasicMaterial({side:T.BackSide,depthWrite:false,fog:false}),moon={value:new T.Vector3().fromArray(moonDirection).normalize()}
  material.defines={OCTAVES:4}
  material.onBeforeCompile=shader=>{
    shader.uniforms.moonAt=moon
    shader.vertexShader='varying vec3 vSky;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSky=position;')
    shader.fragmentShader='varying vec3 vSky;uniform vec3 moonAt;\n'+noise3+shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 d=normalize(vSky);float near=dot(d,moonAt),cloud=strata(d*vec3(5.,9.,5.));
      vec3 cell=floor(d*140.);float star=step(.9965,cellular(cell))*smoothstep(.5,.1,length(fract(d*140.)-.5));
      float disc=smoothstep(.9940,.9946,near);
      diffuseColor.rgb=mix(vec3(.016,.035,.085),vec3(.035,.075,.16),smoothstep(-.1,.7,d.y))+vec3(.5,.66,.95)*(.10*pow(max(0.,near),26.)+.5*pow(max(0.,near),400.))
        +vec3(.12,.18,.30)*smoothstep(.45,.8,cloud)*(.25+pow(max(0.,near),8.))+star*vec3(.8,.9,1.)*(1.-smoothstep(.4,.7,cloud))+disc*vec3(1.5,1.6,1.7)*(.75+.25*strata(d*60.));
      `)
  }
  material.customProgramCacheKey=()=>'cathedral-night'
  return material
}
