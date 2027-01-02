import * as T from 'three'
import {fxMaterial} from '../core/material.js'

const vertex=`
attribute float cutPart;
uniform mat4 pieces[2];
uniform vec3 along,across,plane;
uniform float offset;
varying vec3 chart,face,eye;
varying vec4 plating;
void main(){
  mat4 part=pieces[int(step(0.,cutPart))];
  vec4 view=modelViewMatrix*part*vec4(position,1.);
  face=abs(cutPart)==3.?normal:normalMatrix*mat3(part)*normal;
  eye=-view.xyz;
  chart=vec3(dot(position,along),dot(position,across),dot(position,plane)-offset);
  plating=vec4(color,abs(cutPart));
  gl_Position=projectionMatrix*view;
}`

const fragment=`
varying vec3 chart,face,eye;
varying vec4 plating;
uniform float time,core,radius,quiet,duration,life;
uniform vec2 limits;
uniform vec3 burn,heat;
void main(){
  vec3 n=normalize(face)*(gl_FrontFacing?1.:-1.);
  vec3 view=normalize(eye);
  float incidence=max(0.,dot(n,view));
  vec3 mainLight=normalize(vec3(.44,.8,.42));
  vec3 sky=normalize(vec3(-.84,.5,-.4));
  float key=max(0.,dot(mainLight,n)),fill=max(0.,dot(sky,n));
  float edge=1.-incidence;
  vec3 light=vec3(.17,.24,.35)+key*vec3(1.05,.89,.73)+fill*vec3(.45,.87,1.58);
  vec3 c=plating.rgb*light+vec3(.47,.68,.94)*.31*edge*edge*edge;
  c+=vec3(.55,.65,.78)*pow(max(0.,dot(normalize(view+mainLight),n)),31.)*.62;
  float opened=max(0.,core);
  float flash=step(0.,core)*exp(-7.6*opened);
  float age=time-duration*clamp((limits.y-chart.y)/(limits.y-limits.x),0.,1.);
  float local=smoothstep(-.018,.006,age);
  float cut=exp(-6.3*max(0.,age))*local;
  float fire=quiet*exp(-.51*opened)*local;
  vec2 p=chart.xy*9./radius;
  vec2 pixel=fwidth(p);
  float detail=1.-smoothstep(.064,.31,max(pixel.x,pixel.y));
  float grain=.53+(n2(p*1.76)-.3)*.74+detail*.32*(n2(p*6.)-.36);
  float width=max(.021*radius,fwidth(chart.z)*.58);
  float d=abs(chart.z)/width;
  float seam=exp(-d*1.35);
  if(plating.a>2.5&&plating.a<3.5){
    float flicker=.54+.46*sin(chart.x*13.4+time*73.);
    c=plating.rgb*(.06+2.4*(.54+.46*flicker)*exp(-4.*time));
    if(face.z>.5){
      float r=length(face.xy),band=exp(-92.*(r-.69)*(r-.69));
      float lens=exp(-5.3*r*r),power=exp(-11.*time);
      c=vec3(.004,.006,.009)+power*(plating.rgb*(.18+band*2.7+lens*3.1)+lens*vec3(1.7,1.35,1.27));
    }
  }else if(plating.a>1.5&&plating.a<2.5){
    // A cross section through compartment walls, dark conduits and hot ribs.
    vec2 grid=abs(fract(p*vec2(.83,1.17))-.5);
    float ribs=detail*smoothstep(.33,.46,max(grid.x,grid.y));
    float duct=mix(.75,smoothstep(.21,.32,length(grid)),detail);
    float liquid=smoothstep(.43,1.14,grain);
    c=vec3(.024,.022,.021)*(1.+ribs*1.3);
    c+=burn*fire*(.11+liquid*1.65+ribs*.89)*(.27+.73*duct);
    c+=heat*(cut*2.35+flash*.84+liquid*liquid*fire*.73);
  }else{
    vec2 uv=vec2(p.x*.8,p.y*1.8+chart.z*2.);
    uv.x+=.37*floor(uv.y);
    vec2 panel=abs(fract(uv)-.5);
    float join=detail*smoothstep(.40,.49,max(panel.x,panel.y));
    c*=.81+.16*grain-.31*join;
    c*=1.-.78*local*exp(-d*.17)*(.35+.51*grain);
    c*=1.-.36*smoothstep(-.05,.7,core);
    c+=burn*fire*(seam*3.1+.94*exp(-d*.41)*grain);
    c+=heat*seam*(cut*4.8+fire*.81+flash*1.65);
    c+=burn*exp(-d*.31)*cut*1.34;
    c+=heat*flash*edge*edge*.65;
  }
  gl_FragColor=vec4(c*life,1.);
}`

export function splitSteel(uniforms){
  return fxMaterial({vertex,fragment,uniforms,fragmentChunks:['hash21_a','n2'],side:T.DoubleSide,vertexColors:true})
}
