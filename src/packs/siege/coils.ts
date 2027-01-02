// Polar coordinates sweep real cylinders around every focal point. The
// rotating louvres are anchored to their cannon or static shield, while
// the plasma races from the rear collar to the lip at the instant of fire.
export const collarVertex=`
  varying vec3 bodyNormal;
  void main(){
    float type=a1.x,tilt=a1.y;
    float release=(phase-a2.x)*duration;
    float gain=smoothstep(-1.16,-.04,release)*(1.-smoothstep(.0,.48,release));
    float onset=smoothstep(a1.z,a1.z+.125,phase);
    float off=type==0.&&a2.y>.5
      ?1.-smoothstep(a1.w,a1.w+.073,phase)
      :1.-smoothstep(a1.w+.014,a1.w+.15,phase);
    float fade=onset*off;
    if(fade<.0001){gl_Position=vec4(-2.,-2.,0.,1.);return;}
    vec3 X=vec3(cos(tilt),0.,-sin(tilt)),Y=vec3(0.,1.,0.);
    if(type==1.){
      vec3 n=normalize(vec3(cos(tilt),sin(tilt),.31));
      X=rightOf(n);Y=normalize(cross(n,X));
    }
    else if(type==3.){X=vec3(1.,0.,0.);Y=vec3(0.,0.,-1.);}
    vec3 Z=cross(X,Y);
    float angle=uv.x*TAU;
    float z=uv.y;
    float radius=1.,axial=.0;
    if(type==0.){
      radius=.968+.046*sin(z*3.141593);
      axial=mix(-.196,.041,z)-.23*cos(angle)*cos(angle);
    }else if(type==1.){
      radius=.36+.51*pow(abs(z-.62)*1.61,1.3)+.04*sin(z*21.);
      radius*=.9+.08*cos(angle*8.-elapsed*2.7+z*2.);
      float recoil=smoothstep(0.,.078,release)*(1.-smoothstep(.08,.47,release));
      axial=mix(-.89,1.31,z)*(.68+.48*onset)-.12*gain-.38*recoil;
    }else if(type==4.){
      radius=.414+.26*sin(z*3.141593)+.19*pow(abs(z-.5)*2.,2.);
      axial=-.61+1.23*z;
    }else if(type==3.){
      radius=.21+.71*z*z;
      axial=.047+.39*z;
    }else{
      radius=.93-.38*sin(z*3.141593)+.069*cos(angle*6.+z*4.2+elapsed);
      axial=(z-.55)*(type==5.?1.:.77);
    }
    vec3 ring=(X*cos(angle)+Y*sin(angle));
    vec3 center=a0.xyz+(radius*ring+axial*Z)*a0.w;
    bodyNormal=mat3(modelViewMatrix)*ring;
    tile=uv;data=vec4(type,fade,gain,release);
    extra=vec4(angle,a2.z,0.,0.);
    place(center);
  }
`
export const collarFragment=`
  varying vec3 bodyNormal;
  void main(){
    float a=extra.x,z=tile.y,type=data.x,gain=data.z;
    float rail=peak(z-.953,74.)+.74*peak(z-.052,68.)+.51*peak(z-.79,89.);
    float edge=smoothstep(.0,.032,z)*(1.-smoothstep(.968,1.,z));
    float thread=fract((a/TAU)*12.+(type==0.?0.:1.76*z+.27*elapsed));
    float twist=peak(thread-.5,36.);
    float rings=peak(fract(z*8.)-.5,13.);
    float pulse=peak(z-.99-data.w*1.77,12.);
    float fres=pow(max(0.,1.-abs(normalize(bodyNormal).z)),1.6);
    float depth=.39+.61*pow(.5+.5*cos(a*3.+z*1.86+extra.y),3.);
    vec3 col=type==0.?mix(tint,vec3(.024,.47,.91),.73):tint;
    float bands=.32*twist+.51*rail+.12*rings+.19*fres+.45*pulse;
    if(type==1.){
      float corkscrew=pow(.5+.5*cos(a*3.+z*8.-elapsed*10.),15.);
      bands+=corkscrew*gain*.87;
    }
    float energy=type==0.?.81:1.+1.06*gain;
    float hot=energy*bands*depth;
    vec3 metal=mix(dark*.24,col*.37,depth)+bright*(fres*.11);
    vec3 body=metal+col*hot+bright*hot*hot*.72;
    outputLight(body,edge*data.y*sat(.28+hot*.85));
  }
`

// A separate curved barrier is tessellated only for scores which use it.
// Impacts are measured in the plane's own coordinates. Each shot etches its
// own fracture, independent of the time and bearing of previous shots.
export const guardVertex=`
  varying vec3 localView;
  void main(){
    float tilt=a1.y;
    vec3 X=vec3(cos(tilt),0.,-sin(tilt)),Y=vec3(0.,1.,0.),Z=cross(X,Y);
    float age=(phase-a1.z)*duration;
    float fade=smoothstep(.0,.64,age)*(1.-smoothstep(a1.w+.022,a1.w+.16,phase));
    tile=position.xy*1.09;
    float back=a3.x;
    vec3 P=a0.xyz+(X*tile.x+Y*tile.y+Z*(-.23*tile.x*tile.x-back*.176))*a0.w;
    localView=(modelViewMatrix*vec4(P,1.)).xyz;
    data=vec4(fade,(phase-a2.w)*duration,a2.y,back);
    extra=vec4(a0.w,tilt,0.,0.);
    place(P);
  }
`
export const guardFragment=`
  uniform vec4 wallScars[8];
  varying vec3 localView;
  void main(){
    vec2 p=tile;
    float r=length(p),a=atan(p.y,p.x+.00001);
    if(r>1.045||data.x<.001)discard;
    vec3 n=normalize(cross(dFdx(localView),dFdy(localView))+vec3(.000001));
    float fres=pow(1.-sat(abs(dot(normalize(-localView),n))),2.);
    vec2 grid=p*6.,pitch=vec2(1.,1.732051);
    vec2 h0=mod(grid,pitch)-pitch*.5,h1=mod(grid+pitch*.5,pitch)-pitch*.5;
    vec2 cell=dot(h0,h0)<dot(h1,h1)?h0:h1;
    float salt=hash(dot(floor((grid-cell)*8.),vec2(17.,31.)));
    vec2 q=abs(cell);
    float border=.5-max(q.x,dot(q,vec2(.5,.866025)));
    float aa=clamp(fwidth(border),.015,.15);
    float edge=1.-smoothstep(.006,.036+aa,abs(border));
    float ripple=0.,charred=0.,split=0.,pressure=0.,nearby=0.;
    for(int i=0;i<8;i++){
      vec4 hit=wallScars[i];
      if(hit.w<.001)break;
      float dt=(phase-hit.z)*duration;
      if(dt<0.)continue;
      vec2 off=(p-hit.xy)*extra.x;
      float d=length(off);
      float front=d-dt*5.7*blastReach;
      float force=exp(-dt*2.23)*hit.w;
      float scar=exp(-d*1.95)*hit.w*smoothstep(.0,.29,dt);
      // Both envelopes are exactly zero beyond their outer thresholds.
      if(d<2.4&&dt<1.82){
        float az=atan(off.y,off.x+.0001);
        float vein=abs(fract(az*1.91+.084*cos(12.*d+az*5.)+.08*sin(4.*d+az*17.))-.5);
        float crack=peak(vein*d,54.)*(1.-smoothstep(.76,2.4,d));
        split+=crack*hit.w*smoothstep(0.,.11,dt)*(1.-smoothstep(.74,1.82,dt));
      }
      charred+=scar;
      pressure+=force*peak(front,4.);
      ripple+=force*(peak(front,15.)+.38*peak(front+.29,10.));
      nearby+=force*peak(d,2.17);
    }
    float fade=data.x*(1.-smoothstep(.975,1.03,r));
    float burn=data.y;
    if(data.z>.5&&burn>0.){
      float crack=r*.36+salt*.076;
      fade*=1.-smoothstep(crack,crack+.093,burn);
      ripple+=peak(burn-crack,33.)*1.81;
    }
    float rim=peak(r-.973,115.)+peak(r-.923,171.)*.6+peak(r-.803,80.)*.26;
    float veil=.5+.5*cos(16.*p.y+5.*p.x-3.*elapsed+.73*salt);
    float inlay=peak(r-.855-.018*sin(19.*a+elapsed),121.);
    float rib=pow(.5+.5*sin(a*24.+3.*elapsed),8.)*peak(r-.9,12.);
    float energy=edge*(.29+.21*veil+.55*pressure)+.17*veil+.14*salt;
    energy+=.97*rim+.25*inlay+.39*rib+.24*fres;
    float high=ripple+.59*nearby+.84*split;
    float back=data.w;
    if(back>.5){
      energy=.1+.39*edge+.41*rim+rib*.35;
      fade*=.48;
    }
    float loss=1.-.84*sat(charred);
    vec3 ice=mix(tint,vec3(.018,.54,.91),.81);
    vec3 body=mix(dark*.16,ice,energy)*(.41+energy)*loss;
    vec3 emissive=tint*high+bright*(max(0.,energy-.57)*.57+.56*high);
    outputLight(body+emissive,fade*sat(.23+energy*.71+high));
  }
`
