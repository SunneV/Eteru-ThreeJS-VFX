import {form,ink,finish} from './light.js'
const link=`
varying vec2 tile;
varying vec3 state;
`
export const fragmentVertex=link+form+`
attribute vec4 info;
void main(){
  float a=info.x,h=info.y,seed0=info.z,seed1=info.w;
  vec3 start=body(a,h,floor(seed0*16.));
  float delay=.012+.1*(1.-h)+.009*seed0;
  float flight=max(p-.801-delay,0.);
  float progress=flight*7.7;
  float size=(.105+.376*seed0)*smoothstep(0.,.062,progress)*(1.-smoothstep(.42,.91,progress));
  vec3 direction=normalize(vec3(start.x,.1,start.z));
  vec3 q=start+direction*progress*(.76+2.06*seed1);
  q.y+=progress*(2.76+3.46*seed0)-progress*progress*5.45;
  q.xz+=wind*.14*progress*progress;
  // Each panel tumbles in object space. Its centre is found on the same
  // parametric surface used for the intact ward, even while scrubbing.
  float tilt=seed0*TAU+progress*(4.+4.8*seed1),spin=a*TAU+progress*3.59;
  vec3 right=vec3(cos(spin),0.,sin(spin));
  vec3 up=vec3(sin(spin)*sin(tilt),cos(tilt),-cos(spin)*sin(tilt));
  q+=size*2.*(right*position.x+up*position.y*(1.+.62*seed1));
  float opacity=1.-smoothstep(.872,.985,p);
  tile=position.xy*2.;
  state=vec3(opacity*step(.0001,size),seed0,sin(spin-tilt));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
}`
export const fragmentFragment=link+ink+`
void main(){
  float count=4.+floor(state.y*3.);
  vec2 q=tile;
  q.x+=q.y*(state.y-.5)*.49;
  float side=TAU/count;
  float angle=mod(atan(q.x,q.y+.00001)+side*.5,side)-side*.5;
  float d=cos(angle)*length(q)-.635;
  float border=stroke(d,.034);
  float plane=1.-smoothstep(-.046,.028,d);
  float facet=.42+.42*smoothstep(-.032,.032,angle);
  float reflection=.64+.36*state.z;
  vec3 color=mix(gem,metal,.45)*(.39+.46*reflection)*facet;
  color+=pearl*pow(sat(state.z),10.)*.92;
  color=color*plane+lit(.71)*(1.8*border+.28*flare(d,.083));
  gl_FragColor=vec4(color*state.x*stylePower,sat(.66*plane+.19*border)*state.x);
`+finish+`}`
export const sparkVertex=link+`
attribute vec4 info;
void main(){
  float k=info.x,angle=info.y,rand=info.z,x=info.w;
  vec2 d=wheel(angle);
  float width=.08,height=.08,tint=x,orient=0.,opacity=1.;
  vec3 at=vec3(0.);
  if(k==0.){
    float life=fract(zt*(.12+.23*x)+rand);
    float radius=1.86+1.94*x;
    vec2 polar=wheel(angle+.23*zt);
    vec2 drift=polar*radius+wind*sq(life)*.11;
    at=vec3(drift.x,.11+life*(1.4+3.53*x),drift.y);
    width=.025+.061*x*x;height=width;
    opacity=sin(life*PI)*smoothstep(.04,.31,p)*(1.-smoothstep(.82,.94,p));
    opacity*=.29+.57*sq(sin(zt*(3.+x)+angle));
  }else if(k<3.){
    float local=k==1.?phaseA:phaseB;
    float age=sat(local/(.22+rand*.46));
    float reach=age*(.73+2.46*rand);
    vec3 n=vec3(d.x,.88*d.y+.38,1.15*(x-.5));
    at=(k==1.?hitA:hitB)+n*reach;
    if(hand==3.)at=vec3(d.x*2.7,.3+5.23*rand,d.y*2.7)+n*reach;
    at.y+=.86*age-1.6*age*age;
    at.xz+=wind*.096*age*age;
    height=.043+(.198+rand*.33)*(1.-age)*x;
    width=.028+.035*x;orient=-angle;
    opacity=smoothstep(.002,.052,age)*(1.-smoothstep(.15,.83,age));
  }else if(k==3.){
    float dawn=smoothstep(.0,.121,p-rand*.031);
    float lift=smoothstep(.105,.188,p);
    float radius=1.29*(1.-lift);
    vec2 star=wheel(angle+.65*zt);
    at=vec3(radius*star.x,2.44+.77*star.y+.94*lift,radius*star.y*.43);
    width=.287;height=.34;orient=-angle-.65*zt;
    opacity=dawn*(1.-lift);
  }else if(k==4.){
    float arrival=smoothstep(.038,.175,p);
    at=vec3(0.,2.44+arrival*.97,0.);
    width=.76+.65*arrival;height=width;
    opacity=arrival*(1.-smoothstep(.182,.254,p));orient=zt*.36;
  }else if(k==5.){
    at=x<.5?hitA:hitB;
    width=x<.5?1.07:1.55;height=width*.63;
    opacity=x<.5?forceA:forceB;orient=.1;
  }else if(k==7.){
    float summit=hand==0.?3.725:hand==1.?5.61:hand==2.?5.716:hand==3.?3.45:hand==4.?3.91:2.93;
    at=vec3(0.,summit,hand==5.?.58:0.);
    width=2.63;height=.73;
    opacity=exp(-sq((p-.373)*50.));
  }else{
    float radius=hand==0.?3.41:hand==1.?1.82:hand==2.?2.89:hand==3.?3.09:hand==4.?3.07:1.96;
    at=vec3(d.x*radius,.174,d.y*radius);
    width=.74;height=.43;
    opacity=(.18+.28*sq(cos(zt+angle)))*smoothstep(.072,.24,p)*afterglow;
  }
  vec4 view=modelViewMatrix*vec4(at,1.);
  vec2 axis=wheel(orient);
  vec2 offset=mat2(axis.y,axis.x,-axis.x,axis.y)*(position.xy*vec2(width,height));
  view.xy+=2.*offset*length(modelMatrix[0].xyz);
  tile=position.xy*2.;state=vec3(k,opacity*restore,tint);
  gl_Position=projectionMatrix*view;
}`
export const sparkFragment=link+ink+`
float rod(vec2 a,vec2 b){
  vec2 line=b-a;
  vec2 delta=tile-a;
  return length(delta-line*sat(dot(delta,line)/dot(line,line)));
}
void main(){
  float kind=state.x,opacity=state.y,r=length(tile);
  float intensity=2.1*exp(-8.*r*r);
  if(kind==3.){
    vec2 base=vec2(0.,.72),left=vec2(-.49,-.54),right=vec2(.49,-.54);
    float shape=floor(4.*state.z);
    float line=min(rod(base,left),rod(base,right));
    if(shape==0.)line=min(line,rod(vec2(-.33,-.1),vec2(.33,-.1)));
    if(shape==1.)line=min(line,rod(left,right));
    if(shape==2.)line=min(rod(base,vec2(0.,-.77)),min(rod(left,-left),rod(right,-right)));
    if(shape==3.)line=min(rod(base,vec2(0.,-.77)),abs(lozenge(tile,vec2(.55,.74))));
    intensity=1.52*stroke(line,.077)+.44*flare(line,.144);
  }else if(kind>3.){
    intensity=1.79*exp(-5.3*r)+ray(tile,.023)+1.62*exp(-92.*r*r);
    intensity*=1.-smoothstep(.6,.993,r);
  }else if(kind==0.)intensity+=ray(tile,.039);
  gl_FragColor=vec4(lit(.48+.25*state.z)*intensity*stylePower,opacity);
`+finish+`}`

