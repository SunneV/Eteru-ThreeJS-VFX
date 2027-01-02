import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

const common=`
  uniform float turn,age,shift,shatter,drain,charge,fade,rupture,halfSide,dismiss,overload;
  uniform vec3 ink,tint,flare,site;
  varying vec2 tile;
  varying vec3 localPos,viewer;
  varying vec4 styleKey;
  varying float visiblePart,cutPlane;
`
const vertex=common+`
  attribute vec4 traits;
  attribute vec3 hub;
  mat2 spin(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
  void main(){
    vec3 p=position;
    tile=uv;styleKey=traits;
    float start=traits.z*6.2831853;
    float cycle=turn+shift;
    float act=traits.y;
    float sway=sin(cycle+start);
    vec3 centre=vec3(0.,2.55,0.);
    float t=max(0.,age);
    float hit=step(0.,age)*exp(-9.*t)*sin(t*19.);
    if(act==1.||act==2.)p.xy=spin((turn-2.261947)*(act==1.?1.:-1.))*(p.xy-centre.xy)+centre.xy;
    if(act==3.){
      p.z+=.11*sin(p.y*4.6+cycle*3.+start*.16)+.041*sin(p.x*7.+cycle*5.);
      p.x+=.057*sin(p.y*3.-cycle*4.);
    }
    if(act==4.)p.y+=.19*sway;
    if(act==5.||act==6.){
      p.xz=spin((turn-2.261947)*(act==5.?1.:-1.))*p.xz;
      p.y+=.12*sway;
    }
    if(act==7.)p.xyz+=(hub-centre)*(.087*sway-.17*hit);
    if(act==8.){
      float a=.13*sway+.58*hit;
      p.yz=spin(a)*(p.yz-hub.yz)+hub.yz;
    }
    if(act==9.)p.xz+=.091*sin(vec2(19.,11.)*p.y+cycle*7.+start)*sin(tile.y*3.14159);
    if(act==10.){
      float beat=pow(.5+.5*cos(turn*3.-p.y*.84),6.);
      p.xz*=1.+.117*beat;
    }
    if(act==11.)p.xz+=.16*(1.-tile.y)*vec2(sin(4.*p.y+cycle),cos(3.*p.x+cycle*2.));
    if(act==12.)p.xz=spin((turn-2.261947)*2.)*p.xz;
    if(act==13.){
      float a=turn-2.261947;
      p.xy=spin(2.4*(cos(a)-1.))*(p.xy-centre.xy)+centre.xy;
    }
    if(act==16.){
      p.z+=.21*sin(length(p.xy-centre.xy)*12.-cycle*5.);
      p.z+=hit*.54*sin(12.*distance(p,site)-16.*turn);
    }
    if(act==17.){
      p.x+=.29*sin(6.*tile.y+cycle*2.+traits.z*1.6)*(1.-tile.y);
      p.z+=.17*cos(9.*tile.y+cycle*3.+traits.z);
      p.y+=.09*sway;
    }
    float d=distance(p,site);
    vec3 push=normalize(p-site+vec3(.001,.001,-.07));
    float delay=clamp(p.y*.126+.23*traits.z,.04,.86);
    float build=smoothstep(delay-.04,delay+.13,charge);
    float split=smoothstep(.04+.071*min(d,5.),.48+.18*traits.z,t)*shatter;
    visiblePart=build*(1.-smoothstep(.41,.72,t+traits.z*.16)*shatter);
    p.z-=.46*hit*exp(-.67*d);
    p+=(push*.63+vec3(0.,1.43,0.))*(1.-build)*fade;
    if(dismiss>.5){
      float f=smoothstep(.39,.98,turn/6.2831853);
      p.xz=spin(4.3*f+f*p.y*.78)*p.xz;
      p=mix(p,centre,f);
      visiblePart=mix(visiblePart,1.-smoothstep(.97,1.,f),smoothstep(.15,.55,f));
    }
    vec2 normal=vec2(.64,.768375);
    cutPlane=dot(p.xy-site.xy,normal);
    if(rupture==1.){
      // Spiralling compression gathers the surface into the contact point.
      float gather=smoothstep(.04,.44+.06*traits.z,t);
      vec3 arm=p-site;
      arm.xy=spin(gather*(3.74+.87*d))*arm.xy;
      p=site+arm*(1.-.998*gather);
      p.z-=1.4*gather*gather;
      visiblePart*=1.-smoothstep(.72,.99,gather);
    }else if(rupture==2.){
      // Each side uses the same undeformed cut plane for exact seams.
      float slide=smoothstep(.037,.57,t);
      vec3 foot=p-site;
      foot.xy=spin(.68*slide*halfSide)*foot.xy;
      p=site+foot+vec3(normal*2.83*halfSide*slide,-slide*.86);
      p.y-=2.2*slide*slide;
    }else{
      p.xy=spin(split*(start-3.))*(p.xy-hub.xy)+hub.xy;
      p+=(normalize(hub-site+vec3(.01,.17,-.9))*4.+vec3(sin(start),.4-3.*split,cos(start)))*split;
    }
    localPos=p;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    viewer=-mv.xyz*mat3(modelViewMatrix);
    gl_Position=projectionMatrix*mv;
  }`
const fragment=common+`
  float line(float x,float width){return exp(-abs(x)/width);}
  float ridge(float x,float sharp){return pow(.5+.5*cos(x),sharp);}
  void main(){
    if(visiblePart<.002||halfSide*cutPlane<0.)discard;
    vec3 p=localPos;
    vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(.000001));
    vec3 eye=normalize(viewer);
    float fres=pow(max(0.,1.-abs(dot(eye,n))),2.);
    vec3 env=reflect(-eye,n);
    float sun=ridge(env.y*6.-env.x*2.+cos(turn),17.);
    float sid=styleKey.z;
    float m=styleKey.x;
    float x=tile.x,y=tile.y;
    vec2 ends=min(tile,1.-tile)/max(fwidth(tile),vec2(.00003));
    float edge=exp(-min(ends.x,ends.y)*1.46);
    float spine=line(x-.5,.024);
    float tick=turn+shift;
    float scroll=6.2831853*(x+2.*y+sid)-tick*2.;
    float pulse=ridge(scroll,5.);
    float field=.18+.24*fres+.11*sun;
    float wire=.82*edge;
    float hot=edge*pulse;
    vec3 dye=tint;
    if(m==0.){
      field=.054+.1*sid+fres*.45+sun*.16;
      wire=.67*edge+.09*ridge(16.*p.y+tick*2.,7.);
      hot+=ridge(9.*p.x+5.*p.y-tick*3.,13.)*.34;
    }else if(m==1.){
      field=.16+.18*sid+sun*.44+.21*pulse;
      wire+=.5*spine+.25*ridge(x*16.,9.);
    }else if(m==2.){
      field=.12+.29*sid+.23*sun+.13*cos(y*5.+sid*23.);
      wire+=.52*line(x-y,.021)+.4*line(x+y-1.,.026);
      hot+=ridge(p.y*4.2+p.x*2.7-tick*3.,31.);
    }else if(m==3.){
      float wave=sin(p.x*6.+p.y*4.+tick*2.)+.5*sin(p.z*11.+p.y*7.-tick*3.);
      float a=p.x*19.+p.z*8.+sin(p.y*4.+tick*2.)*2.+wave*1.6;
      float b=p.y*13.+p.z*4.-wave*2.3+tick*5.;
      float foam=ridge(a+b*.44,11.)*ridge(b-a*.13,2.);
      field=.34+.17*wave+.21*fres+.16*sun;
      wire=.44*edge+.23*ridge(a-tick,6.)+foam*.83;
      hot=foam*.68+ridge(b,14.)*.2+edge*pulse*.64;
      dye=mix(tint,vec3(.024,.39,1.),.49+.21*sin(a*.25));
    }else if(m==4.){
      float tongues=sin(x*14.+sin(y*11.-tick*4.)+tick*2.)*.23;
      float burn=1.-smoothstep(.46,1.08,y+sin(x*8.+tick*3.)*.14+tongues);
      field=(.24+ridge(x*24.+tongues*6.,1.)*.44)*burn;
      hot=burn*burn*.46;dye=mix(ink,tint,.32+burn*.29);wire=(edge+line(x-.5+tongues,.082))*burn;
    }else if(m==5.){
      field=.13+.33*sin(x*3.14159)+.12*sun;
      wire=.39*edge+.56*spine+ridge(x*33.+sin(y*6.),10.)*.14;
    }else if(m==6.){
      float glyph=abs(sin(x*185.+sin(y*5.+floor(x*41.)*8.1)*2.8));
      wire=edge+.57*line(glyph,.26)+.5*line(y-.14,.036);
      field=.1+.18*pulse;hot+=.53*ridge(x*37.699-tick*4.,14.);
    }else if(m==7.){
      field=.18+sin(x*3.14159)*.32+.14*sun;
      wire+=.41*spine+.24*ridge(27.*abs(x-.5)-y*19.+tick,12.);
    }else if(m==8.){
      float arc=sin(y*26.+tick*6.)*.14+sin(y*79.-tick*5.+sid*33.)*.08;
      wire=line(x-.5+arc,.19);hot=2.*wire*wire;field*=.3;
    }else if(m==10.){
      dye=mix(mix(ink,tint,smoothstep(.04,.44,sid)),flare,smoothstep(.52,.83,sid));
      field=.49+.24*sun+.13*sin(y*5.+tick);
      wire=.47*edge+.41*line(sin(6.2831853*x+y*4.),.13);
      hot=.57*edge*pulse+.19*ridge(y*14.+tick*2.,12.);
    }else if(m==11.){
      vec2 uv=vec2(x*2.7+sid*34.,y*6.7+sin(tick+y*5.));
      float vapor=n2(uv+n2(uv*1.71+cos(tick))*1.94);
      float ash=n2(uv*3.1+vapor*2.2+sin(tick*2.));
      float veil=smoothstep(.17,.94,vapor+.4*ash)*sin(3.141593*x);
      field=(.13+.44*vapor+.39*fres)*veil;
      wire=.24*edge*veil;
      hot=.41*line(vapor+.22*ash-.69,.061)*veil;
      dye=mix(tint,vec3(.39,.65,.85),.27+ash*.35);
    }else{
      field=.16*fres;wire=edge*.47+ridge(19.*x+sin(7.*p.y+tick*2.)*3.,8.)*.23;
    }
    vec3 delta=p-site;
    float d=length(delta);
    float t=max(age,0.);
    float rad=t*12.;
    float contact=step(0.,age)*(1.-smoothstep(.27,.58,t));
    float echo=line(d-rad,.09)+.42*line(d-.71*rad,.16);
    float z=atan(delta.y,delta.x+.0001);
    float fracture=abs(fract(z*1.91+.091*sin(13.*d+z*3.)+.06*sin(27.*d)+shift)-.5)*d;
    float cracks=line(fracture,.022)*smoothstep(d,d+.5,rad);
    float hole=smoothstep(.0,.25,t)*shatter;
    if(rupture==0.&&d<hole*(2.5+.34*sin(z*9.)))discard;
    if(rupture==1.)hot+=contact*(.67*ridge(z*3.+d*3.-turn*5.,9.)+.52*line(d+10.*t-4.,.23));
    if(rupture==2.){
      float seam=line(cutPlane,.042)+.44*line(cutPlane,.17);
      hot+=4.2*seam*smoothstep(.0,.072,t)*(1.-smoothstep(.23,.53,t));
    }
    hot+=contact*(echo+cracks*(1.-drain)*1.27+.43*edge)+.68*line(visiblePart-.45,.2);
    wire+=drain*contact*(line(d+t*11.-3.5,.15)+.43*ridge(z*4.+d*4.+tick*6.,7.));
    if(styleKey.y==10.)hot+=.45*pow(.5+.5*cos(turn*3.-p.y*.84),6.);
    if(styleKey.y==16.)hot+=.42*ridge(d*11.-turn*5.,9.)+.52*contact*line(d-.51*rad,.19);
    if(overload>.5)hot+=ridge(tick*11.+sid*5.,14.)*.74*edge;
    float light=max(0.,field+wire+hot);
    vec3 col=mix(ink,dye,clamp(.24+field+wire,0.,1.))+flare*(hot*.86+.16*wire);
    gl_FragColor=vec4(col,clamp(light*styleKey.w,0.,1.)*visiblePart);
  }`

export function enamel(shared,halfSide){
  const uniforms={...shared,halfSide:{value:halfSide}}
  return fxMaterial({uniforms,vertex,fragment,fragmentChunks:['hash21_a','n2'],transparent:true,side:T.DoubleSide,
    depthWrite:false,forceSinglePass:true,blending:T.AdditiveBlending})
}
