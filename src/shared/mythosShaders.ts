export const base=`
    uniform float lod,chrono,phase,turb,style,jitter,culture;
    uniform vec2 wind;
    uniform vec3 dark,tint,light,inscription;
    varying vec4 vt;
    varying vec2 uv0;
    const float TAU=6.28318530718;
    float age(vec2 s){return sat((phase-s.x)/s.y);}
    float dt(float x){return smoothstep(.0,.13,x)*(1.-smoothstep(.59,1.,x));}
  `

export const fragment=`
    float n(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    float silk(vec2 p){
      float a=n(p);
      if(lod>=3.)return a;
      float b=n(mat2(1.74,1.43,-1.43,1.74)*p+.45);
      if(lod>=2.)return .64*a+.36*b;
      return .51*a+.31*b+.18*n(5.41*p+1.);
    }
    float band(float d,float w){float f=clamp(fwidth(d)*.69,.0005,.021);return 1.-smoothstep(w-f,w+f,abs(d));}
    vec3 grade(float x){
      x=sat(x);
      if(style>2.5)x=floor(x*3.99)/3.;
      vec3 col=mix(mix(dark,tint,smoothstep(.03,.52,x)),light,smoothstep(.51,1.,x));
      return col * (style==0.?1.45:style==1.?.84:1.04);
    }
  `

// `air`: the code of mythosFlights.js for a score with wings or feathers, else ''.
const ribbonOf=(air='')=>({
  vertex:`
      attribute vec4 ribbon,schedule;
      attribute vec3 neighbour;${air&&`
      varying vec3 flew;${air}`}
      void main(){
        float q=age(schedule.xy),u=ribbon.x,k=ribbon.w;
        float hit=dt(q);
        if(hit<.0001){gl_Position=vec4(3.,3.,3.,1.);return;}
        float tip=smoothstep(.0,.48,q)*1.12;
        float tail=smoothstep(.51,1.,q);
        float extent=smoothstep(-.05,.08,tip-u)*smoothstep(-.045,.14,u-tail);
        vec3 p=position;
        float rotation=schedule.z*(q-.43);
        p.xz=rot(rotation)*p.xz;
        p.xz*=.67+.33*smoothstep(.0,.42,q);
        p.xz+=wind*(.018*q+.021*q*q)*p.y*.45;
        vec3 dp=neighbour;
        dp.xz=rot(rotation)*dp.xz*(.67+.33*smoothstep(.0,.42,q));
        dp.xz+=wind*(.018*q+.021*q*q)*dp.y*.45;
        float flutter=.033*turb*sin(21.*u-chrono*4.+k*TAU)*sin(3.14*u);
        p.xz+=vec2(flutter,-flutter*.62);
        if(culture==1.){
          p.y+=.24*turb*sin(7.*u+chrono*6.8+k)*smoothstep(.0,.4,q);
          p.x+=turb*.087*sin(33.*u-chrono*7.+k*24.);
        }
        ${air&&`flew=vec3(0.);
        float way=schedule.z;
        vec2 last=burning(way,schedule.w);
        float burn=smoothstep(last.x,last.x+last.y,q+.14*(k-.5));
        if(way>7.5){
          float tick=schedule.w,ahead=u+.02;
          vec2 blown=airOf(position,u,k,way,tick);
          p=airborne(position,u,k,way,tick,0.);
          dp=airborne(position+neighbour*.5,ahead,k,way,tick,0.)-p;
          // It opens as one piece and burns down from the tips when it is over.
          extent=smoothstep(-.05,.08,smoothstep(.0,.2,q)*1.12-u)*smoothstep(.0,.16,1.17-1.25*burn-u);
          float live=.026*turb*sin(9.*u-chrono*5.+k*TAU)*u;
          if(culture==1.)live+=.06*turb*sin(6.*u-chrono*7.+k*TAU)*u;
          if(way>47.5){
            extent=smoothstep(.0,.3,q)*(1.-burn)*(1.-smoothstep(.55,1.,u));
            live*=2.;
          }else if(way>15.5)extent=smoothstep(.05,.2,q-.1*k)*smoothstep(.0,.3,1.3-1.6*burn-u);
          p.xy+=live*vec2(-.4,1.);
          p.xz+=wind*(.018*q+.021*q*q)*p.y*.45;
          flew=vec3(blown,way>15.5&&way<47.5?1.:0.);
        }
        `}vec4 mv=modelViewMatrix*vec4(p,1.);
        vec2 tangent=(modelViewMatrix*vec4(dp,0.)).xy;
        vec2 across=vec2(-tangent.y,tangent.x)/max(.0001,length(tangent));
        float halfWidth=ribbon.z*(.33+.67*sqrt(max(.0,sin(u*3.14))))*sqrt(extent);
        ${air&&`// The air spreads the vanes, a loose feather is a leaf with a point.
        halfWidth*=1.+.3*clamp(flew.y,-.5,1.);
        if(flew.z>.5)halfWidth=ribbon.z*sqrt(extent)*pow(max(.0,sin(3.14*pow(u,.7))),.62);
        `}mv.xy+=across*ribbon.y*halfWidth*length(modelViewMatrix[0].xyz)*1.62;
        gl_Position=projectionMatrix*mv;
        uv0=ribbon.xy;
        vt=vec4(q,hit*extent,k,schedule.w);
      }`,
  fragment:`${air&&`
      varying vec3 flew;`}
      void main(){
        vec2 p=uv0;
        float u=p.x;
        float d=abs(p.y);
        float k=vt.z;
        float grain=silk(vec2(u*19.-chrono*2.9,p.y*2.+k*91.));
        // A hot, displaced plasma filament lies inside a wider translucent sheath.
        float bend=.21*(grain-.5);
        float filament=band(p.y+bend,.041);
        float lightLeak=0.;
        if(lod<2.&&style<2.){
          float ion=n(vec2(u*45.-chrono*5.7,p.y*5.+k*34.8));
          float edge=abs(p.y+1.23*bend+.14*(ion-.5));
          float curl=.39+.21*sin(15.*u+4.1*chrono+k*23.);
          lightLeak=band(edge-curl,.013)*(.19+.58*ion)*grain;
          d=mix(d,edge,.49+.22*d);
        }
        float stroke=1.-smoothstep(.01,.91,d);${air&&`
        if(flew.z>.5){
          // Fine barbs that lean to the tip on both sides of a bright quill, one
          // vane narrower than the other and torn open here and there.
          d=abs(p.y)*(p.y>0.?1.34:1.);
          float barb=u*1.9-.34*d,torn=smoothstep(.78,.97,sin(barb*13.+k*40.))*smoothstep(.2,.7,d);
          stroke=(1.-smoothstep(.72,1.,d))*(.86+.14*sin(barb*88.))*(1.-.75*torn);
          filament=band(p.y,.055)*(1.-.7*u);
          lightLeak=0.;
        }`}
        float crown=pow(.5+.5*cos(u*13.+k*21.-chrono*5.81),4.);
        float f=pow(stroke,2.)*(.46+.43*grain)+filament*.66;
        if(culture==1.){
          float tongue=silk(vec2(u*6.-chrono*2.15,p.y*3.+k*59.));
          f=sat(f*1.03+smoothstep(.43,.64,tongue)*(.81-.87*d));
          filament*=.45;
        }
        if(style==1.)f*=.18+grain;
        if(style==2.)f=step(d,.53)*(.38+.45*stroke)+.24*filament;
        if(style==3.)f=step(d,.58)*(.55+.45*step(d,.24));
        vec3 col=grade(f+.22*grain+.13*crown)*(.56+.63*crown+filament);
        if(culture==1.&&style<2.){
          col=grade(.61*f+.14*grain+.13*crown)*(.56+.66*crown+filament);
        }
        col+=light*lightLeak*1.57;${air&&'\n        col+=(tint*.3+light*(.05+.5*filament))*flew.x;'}
        if(style==3.)col=mix(dark,col,step(d,.49));
        float alpha=vt.y*sat(.74*f+.24*stroke+.49*lightLeak)*(1.-smoothstep(.77,1.,abs(p.y)));
        if(style==3.)alpha=vt.y*step(d,.58);
        gl_FragColor=vec4(col,alpha);
      }`
})

export const crystal={
  vertex:`
    void main(){
      float q=age(at1.xy),strength=dt(q);
      if(strength<.001){gl_Position=vec4(3.,3.,3.,1.);return;}
      float a=at0.x,b=at0.y,c=at0.z,d=at0.w,key=at1.z,h=at1.w;
      vec3 p=vec3(.0),size=vec3(.24,.83,.24);
      float az=.0,elevation=.0;
      if(key<.5){
        p.y=1.9+.72*sin(3.14*q);
        size=vec3(.81,1.94,.72);az=q*TAU;elevation=.18*cos(chrono*2.);
      }else if(key<1.5){
        float rr=1.33+b*1.72;
        p=vec3(cos(a)*rr,.5+.74*c+.93*sin(q*3.14),sin(a)*rr);
        size*=.78+d*.51;az=a+q*1.11;elevation=.35*sin(a);
      }else if(key<2.5){
        float rr=1.4+1.66*b;
        p=vec3(cos(a)*rr,.1,sin(a)*rr);
        size=vec3(.34,1.04+2.35*d,.38);
        az=-a;elevation=.48;
      }else if(key<3.5){
        p=vec3(3.8*cos(a)+.11*wind.x*q,5.95-6.4*pow(q,1.32)+1.4*b,1.66*sin(a));
        size=vec3(.053,.43,.06)*(.48+c);
        az=chrono*2.;elevation=-.3;
      }else if(key<4.5){
        float u=a+3.1*q;
        p=vec3(cos(u)*1.8,2.4+sin(u)*1.8,.14);
        size=vec3(.19,.62,.22);elevation=u-1.57;
      }else if(key<5.5){
        float rr=4.*q*(.35+c);
        p=vec3(cos(a)*rr,2.05+q*6.57*(b-.18)-4.85*q*q,sin(a)*rr);
        p.xz+=wind*.19*q*q;
        size=vec3(.083,.218,.14)*(.31+d);
        elevation=q*(6.+5.1*b);az=q*8.;
      }else if(key<6.5){
        float u=a+q*4.85;
        p=vec3(2.74*cos(u),2.37+.65*sin(3.*u),1.87*sin(u));
        size=vec3(.12,.29,.135)*(.42+c);az=u*2.;elevation=.4+b;
      }else{
        p=vec3(cos(a)*2.19,5.1-4.24*smoothstep(.15,.55,q),sin(a)*2.19);
        size=vec3(.1,1.4,.09);az=a;
      }
      vec3 v=position*size*(.32+.68*strength);
      v.xy=rot(elevation)*v.xy;v.xz=rot(az)*v.xz;
      vec3 norm=normal;
      norm.xy=rot(elevation)*norm.xy;norm.xz=rot(az)*norm.xz;
      float lux=dot(norm,normalize(vec3(.32,.68,.71)))*.5+.5;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p+v,1.);
      uv0=position.xy;vt=vec4(lux,strength,position.z,d);
    }`,
  fragment:`
    void main(){
      float d=max(abs(vt.z),max(abs(uv0.x),abs(uv0.y)));
      float v=.23+.38*vt.x+.27*d+.18*sin(vt.w*TAU);
      float sparkle=pow(sat(vt.x),14.)*1.9;
      if(lod<2.&&style<2.){
        float strata=sin(21.*uv0.y+13.*vt.z+7.*vt.w+4.2*vt.x);
        v+=.064*strata+.077*silk(uv0*7.2);
        sparkle+=.56*pow(max(0.,strata),16.)*sat(vt.x);
      }
      float fissure=band(silk(uv0*4.3+vt.w*43.)-.5,.011);
      vec3 c=grade(v)*(v+.28*smoothstep(.84,1.,d))+light*(sparkle+.24*fissure);
      gl_FragColor=vec4(c,vt.y*.93);
    }`
}

const sparkOf=(air='')=>({
  vertex:`${air}
    void main(){
      float q=age(at1.xy),strength=dt(q);
      if(strength<.001){gl_Position=vec4(3.,3.,3.,1.);return;}
      vec3 p=at0.xyz;
      float a=at2.x,b=at2.y,c=at2.z,d=at1.w,key=at2.w;
      float stepTime=sat((q-.3*d)/.67);
      float u=stepTime;
      vec2 rs=vec2(1.);
      vec2 radial=vec2(cos(TAU*a),sin(TAU*a));
      ${air&&`if(key>19.5){
        // It rides on its feather until the air tears it off, and then keeps the
        // speed of that feather for a while.
        float f=fract(chrono*(.5+.45*a)+b),old=f*(.35+.5*c)*smoothstep(.25,.85,at1.w+.3*b-.15);
        p=airborne(at0.xyz,at1.w,a,at1.z,key-20.,old);
        p.xz+=radial*(.05+.22*f+.3*old);
        p.y+=(culture==1.?.5:-.45)*old*old;
        u=.1+.86*f;
        rs=vec2(.67,1.43);
      }else `}if(key<.5||key==9.){
        p.xz=rot(at1.z*(q-.43))*p.xz;
        p.xz+=radial*u*(.11+.53*c);
        p.y+=u*(b-.26)*.96;
        if(key>7.5)p=mix(p,vec3(0.,2.52,.11),smoothstep(.0,.91,u));
        rs=vec2(.67,1.43);
      }else if(key<1.5){
        p.xz*=4.;p.y=5.81*(1.-u)+.09;
        rs=vec2(.43,3.8);
      }else if(key==8.){
        p.xz=rot(1.76*u)*p.xz*(2.33-.96*u);
        p.y=.19+u*(2.31+3.46*b);
        rs=vec2(.68,3.98);
      }else if(key<2.5){
        p.xz*=1.53+u;
        p.y=.12+u*(1.22+4.16*b);
        rs=vec2(.46,2.42);
      }else if(key<3.5){
        p.xz=rot(q*4.72)*p.xz*(2.84-u*1.75);
        p.y=.07+u*5.44;rs=vec2(.75,1.7);
      }else if(key<4.5){
        p.xz*=1.+3.*u;p.y=.08+.84*b+u*.58;
      }else if(key<5.5){
        p.xz*=1.+3.6*u;p.y=.18+u*(2.9+5.*b)*(1.-u);
        rs=vec2(.69,1.46);
      }else if(key<6.5){
        p.xz*=.3+4.*u;p.y+=6.94*u*(b-.17)-4.85*u*u;
        rs=vec2(.59,2.51);
      }else{
        p.xz*=3.62;p.y=.23+u*(.33+.94*b);rs=vec2(1.63,.69);
      }
      p.xz+=wind*(.26*u*u)*(.4+b);
      p.xz+=.15*turb*vec2(cos(b*42.+u*8.),sin(a*67.+u*6.));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      rs*=at0.w*(style>2.5?1.36:1.)*length(modelViewMatrix[0].xyz);
      mv.xy+=rot((a-.5)*(key==6.?TAU:1.04))*position.xy*rs;
      gl_Position=projectionMatrix*mv;
      uv0=position.xy;
      vt=vec4(q,strength*dt(u),key,c);
    }`,
  fragment:`
    void main(){
      float d=length(uv0),k=vt.w;
      float inner=exp(-5.*d);
      float alpha=sat(inner*1.33+.32*(1.-smoothstep(.0,1.,d)));
      vec3 c=grade(.34+.27*k+.42*inner)*(1.+2.8*inner);
      if(vt.z==7.){
        float grain=silk(uv0*2.7+vec2(k*81.,chrono*.26));
        float rim=sat(1.-d+.37*(grain-.5));
        float glint=sat((.38+.53*grain)+.22*uv0.y-.13*uv0.x);
        c=grade(.12+.57*glint);alpha=.21*grain*rim*rim*(1.-smoothstep(.72,1.,d));
      }else if(style==3.)alpha=step(abs(uv0.x)+abs(uv0.y),.77);
      gl_FragColor=vec4(c,vt.y*alpha);
    }`
})
// The code of a score without wings is written once.
export const ribbon=ribbonOf()
export const spark=sparkOf()
export const airborne=air=>({air,ribbon:ribbonOf(air),spark:sparkOf(air)})
