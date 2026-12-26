import {sat,hash21_a,noise2} from '../../core/glsl/index.js'

// Distances below are measured in emitter units. Pixel footprints widen
// the finest engraving without letting it gain energy at a distance.
export const shared=`
uniform vec3 gem,metal,pearl,hitA,hitB;
uniform vec2 wind;
uniform float petalTurn,petalSplit,petalBreak;
uniform float insignia,restore,zt,p,openWard,tear,afterglow,phaseA,phaseB,forceA,forceB,hand,seed,stylePower;
const float PI=3.14159265359, TAU=6.28318530718;
${sat}
float sq(float v){return v*v;}
vec2 wheel(float a){return vec2(sin(a),cos(a));}
${hash21_a}
${noise2}
float arch(float x){return 1.-abs(2.*x-1.);}
`
export const ink=`
float stroke(float d,float w){
  float aa=max(.00001,.68*fwidth(d));
  return (1.-smoothstep(max(0.,w-aa),w+aa,abs(d)))*min(1.,1.37*w/aa);
}
float flare(float d,float w){return exp(-abs(d)/w);}
float ray(vec2 q,float edge){
  return min(flare(q.x,edge)*flare(q.y,edge*8.),1.)+flare(q.y,edge)*flare(q.x,edge*8.);
}
float lozenge(vec2 q,vec2 aspect){return (dot(abs(q)/aspect,vec2(1.))-1.)*min(aspect.x,aspect.y);}
float cell(vec2 q){
  const vec2 w=vec2(1.,1.7320508);
  vec2 a=mod(q+w*.5,w)-w*.5,b=mod(q,w)-w*.5;
  vec2 v=abs(dot(a,a)<dot(b,b)?a:b);
  return max(v.x,dot(v,vec2(.5,.8660254)));
}
vec3 lit(float a){return mix(metal,pearl,sat(.16+a));}
`
export const finish=`
  #include <colorspace_fragment>
`
// Parametric surface shared by the shell and the debris launch points.
// Light moves over a fixed silhouette once the dome has closed.
export const form=`
vec3 body(float u,float v,float panel){
  vec2 d=wheel(TAU*u);
  float lat=v*PI*.5;
  float y=.105+3.62*sin(lat);
  float radius=3.62*cos(lat);
  if(hand==1.){
    lat=PI*(v-.5);
    y=2.98+2.63*sin(lat);radius=2.63*cos(lat);
  }else if(hand==2.){
    float lancet=pow(abs(cos(u*8.*PI)),3.);
    y=.105+5.61*v;
    radius=(1.-pow(v,2.38))*(3.04-.67*v)+.19*lancet*sin(v*PI);
  }else if(hand==3.){
    float inner=step(8.,panel);
    float h=(4.64-1.42*inner)*(.97+.05*cos(11.*panel));
    float profile=pow(max(0.,sin(PI*v)),.72);
    float s=(u-.5)*2.;
    d=wheel(panel*TAU/8.+inner*.393+s*(.016+.72*profile)+v*.31);
    radius=.93+inner*.49+(.55+.97*inner)*v+(1.77-.78*inner)*sin(v*PI*.92)-.33*s*s*profile;
    y=.105+h*v-.34*s*s*profile;
    if(insignia>0.){
      float a=petalTurn+panel*2.39+seed*TAU;
      float rise=sin(a)*.36+.19*sin(2.*a);
      float bend=v*v*rise;
      float shock=forceA*exp(-.56*distance(hitA,vec3(d.x*radius,y,d.y*radius)));
      float flutter=.058*sin(a+v*PI)+.37*petalSplit*sin(panel);
      vec2 sc=wheel(flutter);
      d=mat2(sc.y,sc.x,-sc.x,sc.y)*d;
      radius+=bend-.66*shock;
      y+=.29*bend;
      if(petalBreak==1.){
        float angle=3.1*petalSplit;
        radius*=1.-petalSplit;
        d=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*d;
        y=mix(y,2.52,petalSplit);
      }else if(petalBreak==2.){
        float side=sign(sin(panel*TAU/8.+.26+inner*.393));
        d.x+=side*petalSplit*1.41;
        y+=side*petalSplit*1.89;
      }else{
        radius+=petalSplit*(2.91+1.81*sin(panel*6.86));
        y+=petalSplit*(1.9+1.15*cos(panel*4.)-3.72*petalSplit);
      }
    }
  }else if(hand==4.){
    float wall=fract(u*6.+.5)-.5;
    float corner=sqrt(wall*wall+.00015);
    corner=min(corner,.49)-.013*smoothstep(.454,.50,corner);
    radius=(2.91-.58*smoothstep(.68,1.,v))/cos(corner*TAU/6.);
    y=.105+(3.87+.34*pow(wall*2.*wall*2.,3.))*v;
  }else if(hand==5.){
    float r=2.74*(1.-v);
    return vec3(r*d.x,2.93+r*d.y,.58-.56*sq(1.-v));
  }
  return vec3(d.x*radius,y,d.y*radius);
}
`
export const floorVertex=`
varying vec2 xy;
void main(){
  xy=position.xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(xy.x,.138,xy.y,1.);
}`
export const floorFragment=ink+`
varying vec2 xy;
void main(){
  float radius=hand==0.?3.62:hand==1.?2.03:hand==2.?3.1:hand==3.?3.3:hand==4.?3.28:2.17;
  float count=hand==5.?12.:hand==4.?6.:8.;
  float r=length(xy),a=atan(xy.x,xy.y+.00001);
  float f=(a+.0001)/TAU;
  float reveal=smoothstep(-.08,.07,p*6.6-abs(f)*1.91)*smoothstep(0.,.044,p);
  float base=r-radius;
  float rim=stroke(base,.016)+.56*stroke(base+.44,.01)+.32*stroke(base+.379,.006);
  float width=TAU/count;
  float theta=width*(fract(f*count+.5)-.5);
  vec2 q=wheel(theta)*r-vec2(0.,radius-.21);
  float diamond=lozenge(q,vec2(.394,.215));
  float pillar=lozenge(q,vec2(.152,.136));
  float star=flare(length(q),.13)*(.67+.33*sin(zt*4.+cos(a)*4.3));
  float seal=stroke(diamond,.014)+.53*stroke(diamond-.056,.008)+stroke(pillar,.009)+star;
  float tick=abs(fract(f*count*14.+.5)-.5);
  float engraving=stroke(tick,.052)*(1.-smoothstep(.036,.054,abs(base+.21)))*smoothstep(.32,.54,abs(q.x));
  // Additional rotating ring of chevrons, broken into alternating groups.
  float stamps=fract(f*count*6.+zt*.093)-.5;
  float rune=stroke(base+.58-.211*abs(stamps),.009)*(1.-smoothstep(.19,.28,abs(stamps)));
  float signet=stroke(base+.673,.006)*(.52+.28*cos(count*2.*a));
  float fire=pow(.5+.5*cos(a-3.1*zt),7.)+pow(.5+.5*cos(a+2.71*zt),15.);
  float trace=pow(sat(1.-abs(base)/.71),3.)*(.46+.37*sin(5.*a-zt*4.));
  float pool=exp(-r*r*.304)*(.19+.76*forceB);
  vec3 glow=mix(gem,metal,.50)*(.29*trace+.14*flare(base,.17)+pool+.022*exp(-r*r*.03));
  glow+=lit(.63)*(rim*(.87+.31*fire)+seal*(1.06+.19*fire)+.40*engraving+.55*rune+.56*signet+2.12*star*ray(q,.018));
  float wave=stroke(base-max(phaseB,0.)*4.,.027)*forceB;
  glow+=metal*(1.53*wave+forceA*.68*trace);
  gl_FragColor=vec4(glow*stylePower,reveal*afterglow);
`+finish+`}`

