import {finish} from './common.js'
// Arc-length strips are extruded in view space, so even at an oblique
// camera angle the beam has an unbroken white core. Branches orbit it.
const trajectory=`
  vec3 place(float u,float kind,float i,float a,float q){
    if(kind==0.){
      float r=(1.-u)*4.53+.03, phi=a+spin-u*(3.46+q*1.5)-u*u*1.66;
      float amp=sin(PI*u);
      vec2 xz=unit(phi)*r;
      float y=H-amp*(.31+1.23*q)+.17*amp*sin(zt*4.+u*12.+a);
      return vec3(xz.x,y,xz.y);
    }
    if(kind==1.){
      float r=3.+q*1.81;
      float phi=a+u*TAU+spin*(i<2.?-1.:1.);
      float hang=sin(phi+zt*.77+a);
      vec2 xz=unit(phi)*r;
      return vec3(xz.x,H+((i<2.?-.85:.83)+.39*hang)*opening,xz.y);
    }
    if(kind==2.){
      float f=u*flight;
      vec3 center=path(f);
      vec2 offset=vec2(0.);
      if(i>.1){
        float spread=.24+.37*sq(sin(PI*f));
        float angle=a+f*(14.5+q*3.)-zt*4.;
        if(form==1.){angle=PI*mod(i,2.)+f*PI*1.72;spread=1.81*sin(PI*f)+.03;}
        if(form==2.){angle=TAU*mod(i,3.)/3.+f*21.-zt*3.2;spread=1.42*sin(PI*f)+.08;}
        if(form==3.){angle=TAU*mod(i,6.)/6.+zt*.53;spread=2.1-.43*sin(PI*f);}
        if(form==4.){angle+=3.*sin(f*13.);spread=.76*sin(PI*f)+.44*sin(f*38.1-zt*6.66);}
        if(school==2.)spread+=.26*grain*(noise2(vec2(f*34.,i+floor(zt*13.)))-.5);
        if(school==7.)spread+=.21*sin(29.*f-zt*5.);
        float shear=noise2(vec2(f*23.+zt*4.,i+seed))-.5;
        float tear=noise2(vec2(f*67.-zt*7.,q*16.))-.5;
        angle+=grain*(shear*.94+tear*.46);
        spread*=1.+grain*(shear*.78+tear*.29);
        offset=unit(angle)*spread;
      }
      return center+vec3(offset.x,0.,offset.y);
    }
    if(kind==3.){
      float angle=a+u*TAU;
      float radial=front*(.94+.08*q)+.16*sin(angle*11.+i+zt)+.07*sin(angle*28.-zt*6.);
      float y=.18+.49*q+.25*sin(angle*13.+i*3.);
      vec2 xz=unit(angle)*radial;
      return vec3(xz.x,y,xz.y);
    }
    float d=max(age,0.);
    float start=clamp(.65*d-.36,0.,1.),end=clamp(d*1.88+.12,0.,1.);
    float h=mix(start,end,u);
    float v=(school==5.||school==1.)?1.46:.93;
    float radius=h*(2.08+5.33*q);
    radius+=grain*(noise2(vec2(h*14.,a+zt))-.5)*.51;
    float y=(1.-.84*q)*3.76*sin(PI*h)*v+.2+.3*h*sin(a*7.+h*3.);
    vec2 xz=unit(a+.15*h*sin(7.*h+a))*radius;
    return vec3(xz.x,y,xz.y);
  }
`.trim()

export const strands=`
  attribute vec4 info;
  varying vec2 uv0;
  varying vec3 color;
  varying float alpha;
  varying float layer;
  ${trajectory}
  void main(){
    float u=uv.x,k=info.x,i=info.y,a=info.z,q=info.w;
    // Inactive strips have zero width along their entire length.
    if((k==2.&&flight<.0001)||(k==3.&&age<=.0)||(k==4.&&(age<=.0||age>=1.))){gl_Position=vec4(0.,0.,2.,1.);return;}
    float width=0.;
    uv0=vec2(u,(uv.y-.5)*2.);
    layer=k;
    vec3 loc=place(u,k,i,a,q);
    vec3 pos=(modelViewMatrix*vec4(loc,1.)).xyz;
    vec3 diff=mat3(modelViewMatrix)*(place(u+.001,k,i,a,q)-loc);
    vec2 normal=vec2(-diff.y,diff.x)/max(.000001,length(diff.xy));
    color=amber;
    alpha=0.;
    if(k==0.){
      float packet=exp(-sq((u-fract(zt*(.75+q*.17)+q*8.))/.074));
      float ripple=pow(.5+.5*cos(u*21.-zt*16.+i*11.),4.);
      width=(.033+.043*ripple+.103*packet)*(.57+.74*charge)*(.56+.54*opening);
      color=mod(i,3.)<.1?ink*1.84:mix(amber,white,.19*packet);
      alpha=flow*sat(.19+ripple*.63+packet)*sin(PI*u)*.73;
    }else if(k==1.){
      width=.029+.024*q;
      color=i<2.?ink*1.6:amber;
      alpha=seal*opening*(.33+.46*sin(u*PI))*(.56+.4*cos(66.*u+zt*2.7));
    }else if(k==2.){
      float mainRay=1.-step(.5,i);
      width=(mainRay>.5?.388+.15*grain*noise2(vec2(u*5.,zt*12.)):.039+.111*q);
      if(form>0.&&i>.5)width*=1.22;
      if(form==3.&&i>.5)width*=1.5;
      if(mainRay>.5&&form==0.)width*=1.19;
      width*=(.64+.32*thrust+.27*burst)*(.69+.51*noise2(vec2(i+seed,u*34.-zt*9.)));
      color=mainRay>.5?amber:mix(ink*1.4,white,q*.66);
      alpha=thrust*(mainRay>.5?1.:.49+.46*q)*smoothstep(0.,.068,flight);
    }else if(k==3.){
      width=.021+.062*q;
      color=mod(i,2.)<.5?amber:ink*1.7;
      alpha=smoothstep(.04,.18,age)*(1.-smoothstep(.42,1.31,age))*(.39+.17*sin(a+u*84.+zt*7.));
    }else{
      width=(.021+.081*pow(q,3.))*max(.0,sin(u*PI));
      color=mix(amber,white,q*.51);
      alpha=smoothstep(0.,.053,age)*(1.-smoothstep(.12,1.,age))*(.56+.3*q);
    }
    pos.xy+=normal*width*uv0.y*length(modelViewMatrix[0].xyz);
    gl_Position=projectionMatrix*vec4(pos,1.);
  }`
export const glow=`
  varying vec2 uv0;
  varying vec3 color;
  varying float alpha;
  varying float layer;
  void main(){
    if(alpha<.00001)discard;
    float d=abs(uv0.y);
    float thin=exp(-d*d*17.);
    float rim=exp(-sq((d-.55)/.12));
    float speck=1.+.53*noise2(uv0*vec2(144.,6.)-zt*12.);
    vec3 col=color*speck*(.85*thin+.22*rim+.37*(1.-d));
    col+=white*sq(thin)*.72;
    if(layer==2.)col*=.61+.28*noise2(vec2(uv0.x*86.-zt*18.,uv0.y*4.));
    if(layer>=3.)col*=smoothstep(.21,.72,noise2(uv0*vec2(47.,2.)-zt));
    gl_FragColor=vec4(grade(col),max(0.,alpha));
    ${finish}
  }`
