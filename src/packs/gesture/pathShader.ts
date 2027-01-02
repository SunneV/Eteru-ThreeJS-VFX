import {polar as glslPolar} from '../../core/glsl/index.js'

// Both batches use exactly the same stroke positions. Keep the order of the
// branches stable and share one program per mirror variant across presets.
const strokes=`      if(n==0||n==17||n==24||n==33||n==46){
        float dist=(n==0?(1.-e):e)*(1.+z*2.9)*(1.-u*.81);
        if(n==17)dist*=1.24;
        if(n==24)dist*=.63+.27*sin(a*5.);
        pos=center+vec3(dir*dist,dist*(z-.5));
      }else if(n==1||n==20||n==49||n==22||n==45){
        float sl=n==49?s:n==20?-.47:n==22?.11:1.;
        float gain=n==45?.66:1.;
        float x=(u-1.)*5.4+e*6.5-1.6;
        pos=center+vec3(x*gain,sl*x*.59+(z-.5)*(n==22?4.:1.3)+p*(n==20?1.25:.6),1.-p*1.6+s*.27);
      }else if(n==2||n==5||n==7){
        float arc=.32+params.z*1.22;
        float len=(2.65+z*1.12)*u*e;
        pos=center+vec3(s*len*cos(arc-.38+v*.54),len*sin(arc-.38)+p*(.52+sin(v*tau)*.42),z+p*.48);
        if(n==2||n==5){
          float rank=abs(2.*params.z-1.);
          pos.y+=p*(.52+.33*cos(5.2*params.z+v*2.7))-.44*rank;
          pos.x+=s*.51*p*e;
          pos.z+=s*.67*sin(arc*2.7+u*2.8);
        }
        if(n==2){
          float rank=params.z;
          float span=.89+.11*sin(v*4.2);
          float chord=1.84+1.6*rank;
          float lift=rank*3.47-1.11;
          pos=vec3(s*(.19+u*chord)*e,1.81+u*lift*span+sin(2.94*u)*(.61+rank),.31+.83*cos(a*.8)+.93*sin(3.77*u));
          pos.x+=s*.67*p*rank;
          pos.y+=.36*p*cos(4.7*v+a*.22)+.13*rank;
        }
        if(n==5)pos.y+=u*1.1-.65;
        if(n==7)pos.y+=1.55-v*3.4;`
const columns=`      }else if(n==3||n==4||n==29||n==36||n==38){
        float rad=(n==36?.45:2.31)*(.4+.56*z);
        float len=u*e*(2.+z*3.3);
        float ang=a+(n==4?u*1.9:n==36?5.*u-v*4.:.0);
        pos=vec3(rad*cos(ang),len,rad*sin(ang));
        if(n==38){pos.x=f*3.5;pos.z+=.57*sin(f*2.4+spin);}
        if(n==4)pos.x+=.23*p*sin(u*4.+spin);
        if(n==29)pos.xz*=1.1-.46*u;
        if(n==3)pos.y=5.*v*(.4+z*.66)+u*.62;
      }else if(n==6||n==13||n==28||n==30||n==41||n==51){
        float fall=n==6||n==13||n==51?1.:0.;
        float rad=1.1+z*2.4;
        pos=vec3(rad*cos(a+.58*v)+f*.18,fall>.0?5.4*(1.-v)+z*1.4:e*(1.+z*3.7),rad*sin(a+.58*v));
        pos.xy+=vec2(sin(time+a)*.48,f*(n==51?.71:.13));
        if(n==30)pos.y=4.5*v*(1.-v)*(1.+z*2.7)+.31*f;
      }else if(n==8||n==19||n==35||n==50){
        float angle=u*tau*(n==8?1.5:n==35?1.95:.73)+spin;
        float rad=(n==8?.35+u*1.88:n==35?.72:1.55)*(.48+.62*e);
        pos=vec3(cos(angle)*rad,.23+u*(2.9+z*2.4),sin(angle)*rad);
        if(n==19||n==50)pos=vec3(f*3.4,2.4+1.24*sin(angle),rad*cos(angle)+f);
      }else if(n==9||n==10||n==21||n==39||n==47){
        float radius=n==21||n==9?3.7*e*u:.55+2.35*e+z*.54;
        float ang=n==21||n==9?a:b+spin;
        pos=vec3(cos(ang)*radius,.06+.21*params.z,sin(ang)*radius);
        if(n==47)pos.y=1.4+u*.44+.43*s;
        if(n==21)pos.xz+=.098*vec2(sin(u*61.+i),cos(42.*u-i));
        if(n==9)pos.y+=q*2.7*z*u;`
const rings=`      }else if(n==11||n==15||n==25||n==31||n==48){
        float angle=b+spin;
        float rad=.5+e*(.5+z*1.27);
        pos=center+vec3(polar(angle)*rad,sin(b)*s);
        if(n==11)pos=center+vec3(polar(a+e*4.+u*3.86)*2.34,sin(u*3.14));
        if(n==15){
          float lens=b+spin;
          pos=vec3(2.84*cos(lens),2.34+.63*s+1.11*sin(lens+.41*a),1.87*sin(lens))*(.63+.37*e);
          pos.y+=.36*p*cos(3.*b+a);
        }
        if(n==25)pos.y=2.31+(pos.y-2.27)*.42;
        if(n==31){
          float punch=smoothstep(.04,.60,v);
          float edge=pow(.5+.5*cos(5.*b+spin),4.);
          float width=rad*(.51+.48*punch)+edge*.18;
          pos=center+vec3(polar(angle)*width,4.6*punch-3.+.54*cos(3.*b));
          pos.x+=(1.-punch)*1.13;
        }
        if(n==48){pos.x+=s*(1.-v)*2.;pos.y+=s*.72;}
      }else if(n==12||n==14||n==26||n==52){
        float rad=n==14?1.93:n==12?2.45:1.68;
        vec2 d=polar(spin);
        pos=center+vec3(d*rad,.23*dir.y);
        if(n==14)pos=vec3(rad*cos(a),u*4.74,rad*sin(a));
        if(n==12){
          pos.y=center.y+d.y*1.31;
          pos+=vec3(f*(.19+.23*d.y),f*1.13,d.x+f*.37*s);
          pos.x*=.87+.09*cos(v*3.1+a);
        }
        if(n==26){
          vec2 vertex=polar(floor(6.*u)*tau/6.);
          vec2 nextVertex=polar((floor(6.*u)+1.)*tau/6.);
          pos.xy+=mix(vertex,nextVertex,fract(6.*u))*(.35+.3*e);
          pos.z+=.8*sin(a+v*2.1);
        }
        if(n==52)pos.xy=center.xy+d*mix(1.63,2.1,u);`
const special=reflection=>`      }else if(n==16){
        float rad=p*(.6+1.65*e);
        pos=center+vec3(cos(spin)*rad,1.3*f+1.3*v,sin(spin)*rad);
      }else if(n==18||n==23||n==37||n==40||n==44){
        vec2 xy=mix(dir,polar(a*2.41-offset),u)*2.37;
        if(n==23||n==37)xy=vec2(.8*dir.x+(.14+z*.31)*sin(floor(u*14.)*27.+a+floor(v*9.)),2.51*f);
        if(n==44||n==18)xy=vec2(f*3.,1.18*sin(u*4.09+spin));
        pos=center+vec3(xy,z-.5);
      }else if(n==27||n==32||n==34){
        pos=vec3(3.55*f,2.36+1.22*sin(b+spin),2.*sin(spin));
        if(n==27){
          pos=vec3(f*3.49,2.38+1.31*sin(spin)+f*(.81*cos(spin)+.62*s),1.24*cos(spin)+p*s);
          pos.y-=p*(.81-.44*e);
        }
        if(n==34)pos.xz=polar(b+spin)*(.51+u*1.84);
      }else{
        pos=vec3(f*3.8,2.4+dir.y*(1.-v)*2.,dir.x);
        if(n==42){
          float t0=3.56*f;
          pos=vec3(t0,2.31+.64*t0+.33*sin(b+spin)*(1.-v),.84*sin(spin)+f*.51);
          pos.xy+=polar(spin+u*5.)*(1.-e)*1.32;
          ${reflection?`
            float unfolding=smoothstep(0.,.49,v);
            float slope=1.11-abs(fract(.87*u+.3)-.5)*5.7;
            pos=vec3(3.51*f,2.52+slope+.16*cos(spin)+.11*f*s,.66*sin(spin)+.63*u);
            pos.x*=.13+.87*unfolding;
          `:''}
        }
        if(n==43)pos=vec3(dir.x*(1.-v)*3.,2.1+dir.y*(1.-v)*2.,5.*v-3.-u*2.);
      }`

// `air`: the code of flights.js for a score with wings, else ''.
const source=(reflection,air)=>`
    uniform float phase, time, amp, style, offset;
    uniform vec2 wind;
    attribute vec4 params,weights;
    varying vec4 fx;varying float nonce,halo;varying vec3 signature;
    const float tau=6.28318530718;
    ${glslPolar}${air}
    vec3 trace(float u,float v){
      float a=tau*params.z,i=params.w,z=weights.y,s=mod(i,2.)<.5?-1.:1.;
      float e=1.-pow(max(0.,1.-v),2.6),f=2.*u-1.,b=u*tau,p=sin(b*.5),q=sin(tau*.5*v);
      float spin=a+v*3.4+offset;
      vec2 dir=polar(a+offset);
      vec3 center=vec3(0.,2.27,0.);
      int n=int(params.x+.2);
      vec3 pos;
${strokes}
${columns}
${rings}
${special(reflection)}${air&&'\n      pos=aloft(n,pos,u,v,a,s,z,p);'}
      pos.xz+=wind*(.067*v*v+.013*p);
      if(n!=12)pos.y+=.036*amp*sin(13.*u+spin*2.)*s;
      return pos;
    }`
let normal,mirrored

export function gesturePath(reflection,air=''){
  if(air)return source(reflection,air)
  return reflection?(mirrored??=source(true,'')):(normal??=source(false,''))
}
