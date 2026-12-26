import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

const common=`
  uniform float turn,age,shift,drain,charge,blast,shatter,rupture,cutSide,dismiss;
  uniform vec3 ink,tint,flare,site;
  varying vec2 tile;
  varying vec4 part;
  varying vec3 rest,world,eye;
  varying float mask,seam;
  const float TAU=6.28318530718;
  mat2 rotateSand(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`

const vertex=common+`
  attribute vec4 traits;
  attribute vec3 hub;
  void main(){
    vec3 p=position;
    tile=uv;part=traits;rest=position;
    float style=traits.y,key=traits.z;
    float t=max(age,0.),cycle=turn+shift;
    float punch=step(0.,age)*blast*exp(-9.*t)*sin(t*19.);
    float d=distance(p,site),range=distance(hub,site);
    float delayed=max(.0,t-.039*range);
    float brace=step(0.,age)*sin(delayed*27.)*exp(-11.*delayed);
    float sweep=drain*smoothstep(.0,.13,t)*(1.-smoothstep(.17,.55,t));
    if(style==18.){
      p.z-=.41*brace*blast;
      p.x+=sign(hub.x)*(.11*brace-.23*sweep);
      p.y+=.043*sin(2.*cycle+abs(hub.x)*2.1)*min(1.,p.y*.48);
    }else if(style==19.){
      float wave=sin(p.x*3.1+3.*p.z-cycle*2.)+.54*sin(p.x*3.9-4.1*p.z+cycle*3.);
      p.y+=sin(uv.x*3.141593)*sin(uv.y*3.141593)*(.23*wave+.34*brace);
    }else if(style==21.){
      float bend=sin(uv.y*7.+cycle*2.);
      p.xz=vec2(0.,.96)+(p.xz-vec2(0.,.96))*(1.+.133*bend-.34*sweep);
      p.x+=.096*bend*uv.y;
    }else if(style==22.){
      p.xy=rotateSand(turn-.36*TAU)*(p.xy-vec2(0.,2.61))*(1.+.057*sin(3.*turn-.51)-.29*sweep)+vec2(0.,2.61);
      p.z+=.08*sin(cycle*2.+3.14159*uv.y);
    }else if(style==23.){
      float v=uv.y;
      p.x+=v*(.14*sin(4.5*v+cycle*2.+6.*key)+.12*sin(7.*v-cycle*3.));
      p.z+=.08*v*sin(uv.x*7.+v*12.-turn*7.);
      p=mix(p,site,sweep*v*v*.74);
    }
    if(style>=20.)p.z-=.62*punch*exp(-.4*d);
    float threshold=clamp(.042+.088*hub.y+.17*key,.03,.77);
    float rise=smoothstep(threshold-.03,threshold+.22,charge);
    mask=rise*(1.-shatter*smoothstep(.44,.637,t+.061*key));
    p.y*=rise;
    if(dismiss>.5)p.xz*=.2+.8*charge;
    vec2 axis=vec2(.64,.768375);
    seam=dot(p.xy-site.xy,axis);
    if(rupture==1.){
      float f=smoothstep(.031,.431+.096*key,t);
      vec3 delta=p-site;
      delta.xy=rotateSand(f*(4.4+.67*range))*delta.xy;
      p=site+delta*(1.-f)-vec3(0.,0.,1.61*f*f);
      mask*=1.-smoothstep(.71,.99,f);
    }else if(rupture==2.){
      float f=smoothstep(.037,.57,t);
      p.xy=site.xy+rotateSand(.67*cutSide*f)*(p.xy-site.xy)+axis*(2.92*cutSide*f);
      p.y-=2.2*f*f;
      p.z-=.86*f;
    }else if(shatter>.5&&style==19.){
      // A broken dune disperses along the ground, unlike the stone courses.
      float roll=smoothstep(.03,.38,t-.028*d);
      p.xz*=1.+roll*.4;
      p.y=mix(p.y,-.32,roll);
      mask*=1.-roll;
    }else if(shatter>.5){
      float launch=max(0.,t-.011-.022*range);
      float thrust=1.-exp(-4.3*launch);
      vec3 delta=p-hub;
      delta.xy=rotateSand((key-.5)*8.6*thrust)*delta.xy;
      delta.xz=rotateSand(sin(key*23.)*3.*thrust)*delta.xz;
      vec3 eject=normalize(hub-site+vec3(.31*sin(key*82.),.18,-.34));
      p=hub+delta+eject*thrust*(1.9+3.1*key);
      p.y+=launch*(4.81-26.*launch);
    }
    world=p;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    eye=-mv.xyz*mat3(modelViewMatrix);
    gl_Position=projectionMatrix*mv;
  }`

const fragment=common+`
  float thread(float x,float width){return exp(-abs(x)/width);}
  float band(float x,float f){return pow(max(0.,.5+.5*cos(x)),f);}
  // Advect two overlapping samples, so even the turbulent veins close
  // smoothly when the clock wraps from one full revolution to zero.
  float river(vec2 uv,float progress,float span){
    float f=fract(progress);
    uv.y-=span*f;
    return mix(n2(uv),n2(uv+vec2(0.,span)),smoothstep(.07,.93,f));
  }
  void main(){
    if(mask<.005||seam*cutSide<0.)discard;
    vec3 n=normalize(cross(dFdx(world),dFdy(world))+vec3(.000001));
    vec3 view=normalize(eye);
    float rim=pow(clamp(1.-abs(dot(n,view)),0.,1.),2.);
    float x=tile.x,v=tile.y,style=floor(part.y+.5),key=part.z;
    float cycle=turn+shift,t=max(0.,age),d=distance(rest,site);
    float alive=step(0.,age)*(1.-smoothstep(.21,.56,t))*min(1.7,blast);
    float radius=mix(13.3*t,4.6-12.1*t,drain);
    float pulse=alive*(thread(d-radius,.14)+.36*thread(d-radius*.82,.23));
    float glow=0.;
    vec3 delta=rest-site;
    float theta=atan(delta.y,delta.x+.00001);
    float split=abs(fract(theta*2.7+.13*sin(d*18.)+.061*sin(d*48.)+key)-.5)*d;
    float cut=thread(split,.028)*smoothstep(d,d+.42,15.*t);
    if(shatter>.5&&rupture==0.&&d<(2.1+.36*sin(theta*9.))*smoothstep(.0,.21,t))discard;
    if(rupture==2.)glow+=4.2*thread(seam,.048)*smoothstep(.0,.06,t)*(1.-smoothstep(.27,.53,t));
    if(rupture==1.)glow+=.52*alive*band(theta*3.+d*4.8-turn*6.,8.);
    vec3 col;
    float alpha=mask;
    #if defined( VEIL )
      if(style==22.){
        float edge=thread(x-.5,.24)+.7*thread(v-.5,.35);
        col=mix(ink,tint,.71)+flare*(.23+.82*edge+.87*pulse);
        alpha*=part.w*(.65+.35*band(x*18.+key*17.+turn*4.,3.));
      }else{
        float glass=1.-step(22.,style);
        float arc=sin(3.141593*v);
        float wind=n2(vec2(x*7.+key,v*4.-3.*sin(cycle)));
        float a=v*16.+.56*wind;
        float dir=turn*mix(1.,sign(2.61-rest.y),glass);
        float stream=river(vec2(31.*x+wind*1.35+shift,a),dir*3./TAU,14.66);
        float mist=river(vec2(9.*x+wind,v*5.+key),dir*2./TAU,12.31);
        float stripes=band(138.*x+2.6*wind+cos(a-dir*7.),10.);
        float flow=.057+.27*mist+.24*stream+.46*stripes*stream+.34*rim;
        float sun=band(21.*v-dir*10.,7.)*(.46+.76*glass);
        col=mix(ink,tint,stream)+flare*(.37*stripes+.29*stream+sun+.67*rim);
        if(glass>.5){
          alpha*=.31*flow+.17*rim+.09*sun;
          glow+=.57*thread(v-.96,.034);
        }else{
          alpha*=.54*flow*pow(max(0.,sin(3.141593*x)),.56)*(.65+.35*arc);
        }
      }
    #else
      float keyLight=clamp(dot(n,normalize(vec3(-.72,.79,.43))),0.,1.);
      float luster=pow(max(0.,dot(reflect(-view,n),normalize(vec3(-.47,.65,.56)))),16.);
      vec2 grain=rest.xy+rest.z*vec2(.36,.43);
      float rock=n2(grain*3.1+shift);
      float dust=n2(grain*73.+key);
      if(style==18.){
        float level=rest.y*48.+rock*2.1+3.*sin(rest.x*3.1);
        float seamStone=thread(abs(v-.5)-.327,.016);
        float edge=thread(abs(v-.5)-.167,.013);
        float strata=band(level,2.)*.19+band(level*2.23,7.)*.14;
        vec3 base=mix(ink,tint,.048+.16*rock+.12*dust)*vec3(.55,.38,.27);
        float shadow=clamp(.12+.46*keyLight+.12*key+.14*rim+strata*.51,0.,1.);
        col=base*shadow*part.w*part.w+flare*(.028*rim+.069*edge+.21*luster);
        col*=1.-.53*seamStone;
        // A lightning-shaped split through the rock, with no texture atlas.
        float jagged=abs(fract(4.01*v+key*2.7)-.5)-.25;
        float fault=x-.497-.083*sin(3.*v+key*18.)-.097*jagged-.048*rock;
        float crack=thread(fault,.0039);
        float spark=band(cycle*3.-d*3.8,11.);
        float badge=abs(x-.5)+.19*abs(v-.5);
        float signet=thread(badge-.082,.0041)+thread(badge-.062,.0037);
        float engraving=(.71*edge+.77*signet)*smoothstep(.01,.13,v)*(1.-smoothstep(.88,1.,v));
        col*=1.-.74*crack;
        glow+=engraving*(.067+.27*spark)+crack*(.035+.26*spark+1.6*alive*(1.-drain));
      }else if(style==19.){
        float h=rest.x*6.2+rest.z*5.+sin(1.6*rest.x+cycle)*3.11+4.87*rock;
        float ripple=band(2.36*h+5.*cycle+1.93*sin(h*.3+cycle),4.);
        col=mix(ink,tint,.1+.54*rock)*(.12+.43*keyLight+.13*dust+.09*ripple)*vec3(.79,.62,.47);
        glow+=.093*ripple*band(h*.37-cycle,5.)+.087*luster;
        alpha*=smoothstep(.064,.39,rest.y);
      }else{
        float lens=step(.93,part.w);
        float r=length(rest.xy-vec2(0.,2.61));
        float corona=band(TAU*24.*x+cycle*3.,6.);
        col=ink*(.064+.19*keyLight)+tint*(.053+.26*rim+.38*luster);
        glow+=lens*(1.17*thread(r-.48,.031)+.74*thread(r-.32,.016)+.88*corona*smoothstep(.35,.52,r));
        col*=1.-.94*lens*(1.-smoothstep(.29,.384,r));
        glow+=lens*(1.46*thread(r-.32,.042)+1.8*alive*exp(-12.*r*r));
        glow+=.77*(1.-lens)*(thread(v-.32,.06)+thread(v-.66,.062));
      }
    #endif
    glow+=pulse*.97+.81*cut*alive*(1.-drain)+.69*thread(mask-.57,.22);
    gl_FragColor=vec4(col+flare*glow,clamp(alpha,0.,1.));
  }`

export function sandstone(uniforms,veil){
  return fxMaterial({vertex,fragment,uniforms,defines:veil?{VEIL:1}:{},
    fragmentChunks:['hash21_a','n2'],transparent:true,side:T.DoubleSide,
    forceSinglePass:true,depthWrite:!veil,blending:veil?T.AdditiveBlending:T.NormalBlending})
}
