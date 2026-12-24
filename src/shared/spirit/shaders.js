import {wings} from './flights.js'

const head=`
    uniform vec3 lo,mid,hi;
    uniform vec2 wind;
    uniform float age,time,mode,theme,power;
    varying vec4 px,ink;
    const float tau=6.28318530718;
    float gate(){return smoothstep(.0,.021,age)*(1.-smoothstep(.88,1.,age));}
  `

// `air`: the code of flights.js for a score with wings, else ''.
function ink(detail,air=''){
  const vertex=head+air+`
    attribute vec4 pathN,record;
    attribute vec3 tint;
    void main(){
      float f=record.x,z=(age-record.y)/record.z;
      float delay=f*.425;
      float p=z-delay;${air&&`
      vec4 flown=vec4(0.);
      if(air.z>0.&&air.z<${wings}.5){flown=inked(f);z=flown.x;p=flown.y;}`}
      float begin=smoothstep(.0,.099,p);
      float end=1.-smoothstep(.26,.65,p);
      float alpha=begin*end*gate();
      if(z<0.||z>1.1){gl_Position=vec4(2.,2.,2.,1.);px=ink=vec4(0.);return;}
      vec3 at=position;
      float n=record.w;
      vec3 tangent=pathN.xyz;${air&&`
      if(air.z>0.){at=aloft(position,f);tangent=aloft(position+.05*tangent,f)-at;}`}
      float progress=sat(z);
      float fade=pow(sat(4.*f*(1.-f)),tint.x<.5?.71:.21);
      float off=.023*sin(f*16.+n*48.-time*4.)+.009*cos(f*35.-time*7.5);
      at.xz+=(progress*progress*.065)*wind;
      at+=vec3(off,off*.52,off*1.4)*power*(mode==3.?.17:1.);
      at.y+=tint.y*progress;
      if(theme==1.)at.xz*=1.+.094*sin(z*5.+f*4.)*alpha;
      if(theme==2.)at.y+=.17*sin(f*8.+time*3.1)*progress;
      vec4 mv=modelViewMatrix*vec4(at,1.);
      vec2 dir=normalize((modelViewMatrix*vec4(tangent,0.)).xy+vec2(.0001));
      float side=pathN.w*fade*(.65+.55*begin)*(.55+.45*end);
      side*=mode==3.?1.34:mode==1.?.83:1.;${air&&`
      // The air spreads the feathers, a stroke drives fresh ink out to the tips.
      side*=1.+.3*clamp(flown.w,-.5,1.);
      p-=.14*min(1.,flown.z)*smoothstep(.15,.24,p)*(1.-smoothstep(.24,.32,p));`}
      mv.xy+=vec2(-dir.y,dir.x)*side*1.28*length(modelViewMatrix[0].xyz);
      px=vec4(f,sign(pathN.w)*1.28,sat(p),alpha);
      ink=vec4(tint.x,n,tint.z,abs(pathN.w));
      gl_Position=projectionMatrix*mv;
    }`
  const fragment=head+`
    void main(){
      if(px.w<.004)discard;
      float x=px.x,y=px.y,p=px.z;
      vec2 coord=vec2(5.4*x-time*1.71+ink.y*56.,y*4.3);
      float n=.59*fog(coord)+.28*fog(coord*2.72-p*3.12);
      ${detail?'n+=.13*fog(coord*6.35);':'n+=.065;'}
      float tip=1.-smoothstep(.01,.21,p);
      float footprint=clamp(fwidth(y),.006,.6);
      float fine=sin(y*61.+3.7*n-8.*x)*(1.-smoothstep(.03,.24,footprint));
      float turn=theme==2.?.18*sin(x*17.+p*11.):0.;
      float bound=y+turn+.37*(n-.5)*power;
      float rim=abs(bound);
      float cut=smoothstep(.38,.67,p);
      float coverage=1.-smoothstep(.77,1.24,rim+cut*.71);
      float blade=1.-smoothstep(.0,.21,abs(bound-.57));
      float strand=exp(-19.*abs(bound-.37+.09*fine));
      float life=clamp(1.47-.95*rim+.53*(n-.5),0.,1.);
      float intensity=.77+.39*n+.34*tip;
      vec3 color;
      if(ink.x<.5){
        float band=smoothstep(.08,.72,bound+.21*(n-.5));
        color=lo*(.12+1.62*band)+mid*(.072+.96*band+strand)*intensity;
        color+=hi*blade*blade*(1.15+1.75*tip)+mid*.12*max(0.,fine);
        coverage*=.88+.12*n;
      }else if(ink.x<1.5){
        color=mix(mid,hi,pow(life,4.)*.83)*(.68+2.12*life+tip);
        coverage*=life;
      }else{
        color=mix(lo*.17,mid*.46,smoothstep(.42,.93,n+bound*.25));
        color+=hi*.64*strand;
        coverage*=.88;
      }
      float flow=x*11.-time*2.65+ink.y*24.;
      float wake=bound+.167*sin(flow*.52)+.08*(n-.5);
      float fiber=.5+.5*cos(wake*22.+2.8*n+flow*.71);
      float thin=.065/(.065+footprint);
      float threads=smoothstep(.66,.93,fiber)*smoothstep(.16,.71,n)*thin;
      if(ink.w>.12&&mode!=3.){
        float line=abs(wake+.47-.06*fine);
        float etch=(1.-smoothstep(.014,.043+footprint,line))*thin;
        float erode=smoothstep(.36,.88,cut+.42*(1.-n)+.13*fiber);
        color+=mid*.44*threads+hi*etch*(.32+.67*tip);
        color*=.81+.28*n+.11*threads;
        coverage*=1.-.72*erode;
      }
      if(theme==1.){
        float field=bound+.52+.21*sin(x*49.+n*7.);
        float lightning=(1.-smoothstep(.0,.035+footprint,abs(field)))*thin;
        color=mix(lo*.15,color,smoothstep(-.83,.41,bound))+hi*lightning*2.25;
        color+=mid*(exp(-6.*abs(field))*.56+threads*.33);
      }
      if(theme==2.){
        float foam=smoothstep(.48,.74,n)*smoothstep(.11,.8,bound);
        float film=abs(wake-.39+.075*sin(flow*1.9));
        float glint=(1.-smoothstep(.01,.06+footprint,film))*thin;
        color+=hi*(foam*1.28+glint*1.52)+mid*(.28*threads+.24*pow(.5+.5*fine,4.));
      }
      if(mode==3.){coverage=step(.24,coverage);color=ink.x<.5?(bound<.06?lo:(bound>.51?hi:mid)):(life<.51?lo:(life<.87?mid:hi));}
      if(mode==2.)color=mix(color,floor(color*5.)*.2,.78)+mid*.14;
      if(mode==1.){coverage*=.72+.35*n;color=mix(color,mid,.28)*.68;}
      gl_FragColor=vec4(color*ink.z,sat(coverage*px.w));
  `+'\n}'
  return {vertex,fragment}
}

export const fineInk=ink(true)
export const plainInk=ink(false)
export const wingedInk=ink
export const sparks={
  vertex:head+`
    attribute vec4 flight,trail;attribute vec3 parcel;
    void main(){
      float p=(age-flight.w)/trail.z;
      if(p<0.||p>1.){gl_Position=vec4(2.,2.,2.,1.);px=ink=vec4(0.);return;}
      float s=parcel.x,type=parcel.y;
      float loft=type==2.?2.47:type==4.?1.12:type==3.?-.51:.49;
      if(type==1.||type==5.||type==6.)loft=0.;
      vec3 at=position+flight.xyz*(1.-pow(1.-p,1.69));
      at.y-=loft*p*p;
      if(at.y<.03)at.y=.03+abs(at.y)*.14;
      at.xz+=wind*(type==3.?.41:.096)*p*p;
      vec4 mv=modelViewMatrix*vec4(at,1.);
      float size=trail.w*length(modelViewMatrix[0].xyz)*(type==3.?.51+.93*p:1.-.57*p);
      vec2 uv=trail.xy;
      if(type==0.){
        vec2 dir=normalize((modelViewMatrix*vec4(flight.xyz-vec3(0.,loft*p,0.),0.)).xy+vec2(.0001));
        uv=dir*uv.x*(1.46+s*3.8)+vec2(-dir.y,dir.x)*uv.y;
      }
      if(type==2.||type==4.)uv=rot(tau*(p*1.3+s))*vec2(uv.x*1.6,uv.y*.76);
      if(type==6.)uv.y*=.083;
      mv.xy+=size*uv;
      px=vec4(trail.xy,p,gate()*smoothstep(.0,.093,p)*(1.-smoothstep(.31,1.,p)));
      ink=vec4(type,s,parcel.z,0.);
      gl_Position=projectionMatrix*mv;
    }`,
  fragment:head+`
    void main(){
      if(px.w<.004)discard;
      float d=length(px.xy);
      if(d>1.03)discard;
      float n=ink.y,kind=ink.x;
      float lum=max(0.,1.-d);
      vec3 color=mix(mid,hi,ink.z*.7)*2.1;
      float a=lum*lum;
      if(kind<.5){
        float streak=length(vec2(px.x-clamp(px.x,-.41,.4),px.y*.96))-.27;
        float core=1.-smoothstep(.0,.18+fwidth(streak),streak);
        a=sat(.71*lum*lum+.84*core);
        color=mix(color,hi*2.8,.72*core);
      }
      else if(kind<1.5){color=mix(mid,hi,smoothstep(.59,.91,lum))*3.;a=pow(lum,3.2);}
      else if(kind<2.5){float triangle=abs(px.y)+px.x*.34; a=step(triangle,.36);color=mix(lo*.36,mid,smoothstep(.16,.71,triangle+.4*n));}
      else if(kind<3.5){float grain=fog(px.xy*3.1+n*20.+time*.56);a*=.54+.35*grain;color=mix(lo*.51,mid*.54,grain);}
      else if(kind<4.5){
        float tear=length(px.xy-vec2(clamp(px.x,-.46,.21),.0))-.51-.23*px.x;
        a=1.-smoothstep(.0,.11+fwidth(tear),tear);
        color=mix(mid,hi,.54+.31*px.y)+hi*.69*exp(-7.*abs(tear+.13));
      }
      else if(kind<5.5){color=lo*.028;a=1.-smoothstep(.61,.99,d);}
      else{a*=pow(lum,1.3);color=hi*3.;}
      if(mode==3.)a=step(.28,a);
      if(mode==1.)color*=.71;
      gl_FragColor=vec4(color,sat(a*px.w));
  `+'\n}'
}
