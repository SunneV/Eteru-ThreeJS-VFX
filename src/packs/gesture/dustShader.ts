import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

const vertex=flown=>`
      attribute vec4 spread;
      varying vec4 plume,air;
      void main(){
        float t=(phase-params.y-.044*weights.y)/weights.w;
        float a=spread.x,b=spread.y,c=spread.z;
        int kind=int(params.x+.2);
        float age=(t-.54*c)*1.93;
        if(spread.w==3.)age=(t-b)*1.8;
        if(age<0.||age>=1.||t>=1.){
          gl_Position=vec4(2.,2.,2.,1.);plume=air=vec4(0.);return;
        }
        float life=smoothstep(.0,.075,age)*(1.-smoothstep(.32,1.,age))*(1.-smoothstep(.72,1.,t));
        vec2 uv=position.xy;
        float depth=length(modelViewMatrix[0].xyz);
        if(spread.w==3.){
          float radius=.17+3.99*(1.-pow(1.-age,2.3));
          vec3 pos=vec3(uv.x*radius,.054,uv.y*radius);
          pos.xz+=wind*.035*age;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        }else{
          float age0=max(0.,t-age*.68);
          vec3 p=trace(a,age0);
          vec3 delta=trace(a,min(1.,age0+.012))-p;
          float angle=tau*b+time*.046;
          vec3 gas=vec3(cos(angle),sin(angle),sin(c*41.));
          vec3 vel=delta/max(.15,length(delta))*.73+gas*(.17+.84*c);
          if(kind==2||kind==7||kind==5)vel.y+=.93;
          if(kind==51||kind==13||kind==30)vel.y-=.91;
          if(kind==33||kind==9)vel*=1.77;${flown.length?`
          // It keeps the speed of the feather that threw it.
          if(${flown.map(n=>`kind==${n}`).join('||')})vel+=delta*7.;`:''}
          p+=vel*age+gas*weights.x*.86;
          p.xz+=wind*age*age*.097;
          p.y-=.93*age*age;
          p.y=max(.03,p.y);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          vec2 axis=normalize((mat3(modelViewMatrix)*(vel-vec3(0.,1.86*age,0.))).xy+.00001);
          float width=.006+.026*b*b;
          vec2 size=vec2(width,width*(1.17+2.7*c));
          if(spread.w==1.)size=vec2(.17+.49*age+.21*b)*(1.+weights.x);
          if(spread.w==2.)size=vec2(.094+.14*a);
          if(style==3.)size*=1.22;
          mv.xy+=mat2(axis.y,-axis.x,axis.x,axis.y)*(uv*size)*depth;
          gl_Position=projectionMatrix*mv;
        }
        plume=vec4(uv,life,spread.w);air=vec4(a,b,c,age);
      }`

const fragment=`
      uniform vec3 ink,mid,high;
      uniform float time,style;
      varying vec4 plume,air;
      float hashDust(vec2 p){
        vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noiseDust(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hashDust(i),hashDust(i+vec2(1.,0.)),f.x),
          mix(hashDust(i+vec2(0.,1.)),hashDust(i+1.),f.x),f.y);
      }
      void main(){
        vec2 q=plume.xy;
        float d=length(q);
        if(d>1.||plume.z<.004)discard;
        float alpha=plume.z;
        vec3 color=mix(mid,high,.41+.58*air.x);
        if(plume.w>2.5){
          float n=noiseDust(q*11.+air.w);
          float rim=d-.68+.083*(n-.5);
          float crest=exp(-abs(rim)*39.)+.37*exp(-abs(rim+.16)*54.);
          float speed=sin(d*76.-time*9.+n*9.);
          alpha*=crest*(.39+.61*n)+.12*max(0.,speed)*(1.-d);
          color=mix(mid,high,crest);
        }else if(plume.w>1.5){
          float star=exp(-d*6.)+.4*exp(-44.*min(abs(q.x),abs(q.y)))*(1.-d);
          alpha*=star*pow(.5+.5*cos(time*11.+air.y*17.),2.);
          color=high*2.;
        }else if(plume.w>.5){
          vec2 uv=q*2.45+air.xy*63.+vec2(.31,-.42)*time;
          float field=noiseDust(uv);
          float curl=noiseDust(uv*2.51+field*2.1);
          alpha*=.126*pow(1.-d*d,2.)*smoothstep(.15,.83,field*.72+.28*curl);
          color=mid*.86+high*.14;
        }else{
          alpha*=1.-smoothstep(.13,.96,d);
          color*=1.68;
        }
        if(style==1.)alpha*=.67;
        if(style==3.)alpha=step(.24,alpha);
        gl_FragColor=vec4(color,alpha);
      }`

export function dustMaterial(uniforms,pathCode,flown=[]){
  return fxMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    vertexChunks:['sat'],
    vertex:pathCode+vertex(flown),
    fragment
  })
}
