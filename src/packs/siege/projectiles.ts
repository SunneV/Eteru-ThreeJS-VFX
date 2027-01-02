export const metalVertex=`
varying vec3 loc;
void main(){
  vec3 p;
  float opacity=1.,gem=0.;
  if(a3.w<.5){
    float size=a0.w,type=a1.x,tilt=a1.y;
    float angle=TAU*a2.x/a2.y;
    float speed=(type==0.?0.:type==4.?1.5:.33);
    angle+=elapsed*speed;
    vec3 X=vec3(cos(tilt),0.,-sin(tilt)),Y=vec3(0.,1.,0.);
    if(type==1.){
      vec3 n=normalize(vec3(cos(tilt),sin(tilt),.31));
      X=rightOf(n);Y=normalize(cross(n,X));
    }
    vec3 Z=cross(X,Y),R=cos(angle)*X+sin(angle)*Y,T=cross(Z,R);
    float h=mod(a2.x,2.);
    vec3 shape=position*vec3(.069,.14+h*.12,.058);
    float distance=1.;
    if(type==1.){
      shape=position*vec3(.154,.102,.94-h*.34);
      distance=.71+.065*sin(elapsed*3.);
      shape.z-=.12;
    }else if(type==4.){
      shape=position*vec3(.091,.39,.146);distance=1.07;
      shape.x+=shape.y*.21;shape.z+=.34*sin(angle*2.);
      gem=1.;
    }else if(type==5.){
      shape=position*vec3(.115,.17,.42);shape.z-=.19;
    }
    opacity=smoothstep(a1.z,a1.z+.09,phase)*(1.-smoothstep(a1.w+.014,a1.w+.15,phase));
    shape*=opacity;
    p=a0.xyz+(T*shape.x+R*(distance+shape.y)+Z*shape.z)*size;
  }else{
    float f=(phase-a0.w)/(a1.w-a0.w),u=sat(f),id=a3.x;
    vec3 head=flight(u);
    vec3 D=normalize(flight(u+.005)-flight(u-.005)+vec3(.000001));
    vec3 X=rightOf(D),Y=cross(D,X);
    float a=TAU*a3.z/a3.w+elapsed*2.7;
    vec3 R=cos(a)*X+sin(a)*Y,T=cross(D,R);
    float wing=step(.5,a3.z);
    opacity=smoothstep(-.13,.015,f)*(1.-smoothstep(1.,1.053,f));
    vec3 shape=position*mix(vec3(.092,.123,.93),vec3(.031,.083,.32),wing);
    if(id==2.)shape=position*.24;
    else if(id==5.){shape.z*=.66;gem=1.;}
    float s=a2.w*opacity;
    float tail=mix(-.51,-.89,wing);
    if(id==2.)p=head+s*(T*shape.x+R*shape.y+D*shape.z);
    else p=head+s*(T*shape.x+R*(shape.y+wing*(.14-shape.z*.29))+D*(shape.z+tail));
  }
  loc=(modelViewMatrix*vec4(p,1.)).xyz;
  tile=position.xy;data=vec4(opacity,gem,position.z,0.);
  place(p);
}
`
export const metalFragment=`
varying vec3 loc;
void main(){
  vec3 n=normalize(cross(dFdx(loc),dFdy(loc))+vec3(.000001));
  vec3 v=normalize(-loc),h=normalize(v+vec3(-.2,.7,.51));
  float spec=pow(abs(dot(n,h)),17.);
  float fres=pow(max(0.,1.-abs(dot(n,v))),3.);
  float facet=.7+.3*n.y;
  float seam=peak(tile.y,34.)+.6*peak(abs(tile.y)-.23,47.);
  vec3 metal=mix(vec3(.106,.066,.049),tint*.45,data.y);
  vec3 c=metal*facet+vec3(1.,.72,.39)*(.18*facet+spec*1.3)+bright*(fres+.39*seam);
  c*=.77+.22*sin(data.z*24.);
  outputLight(c,data.x);
}
`
export const trailVertex=`
void main(){
  float type=a3.x,index=a3.z;
  float f=(phase-a0.w)/(a1.w-a0.w);
  float thick=step(index,.5),filament=1.-thick;
  float wide=type==1.||type==6.?1.63:type==7.?1.08:.53;
  bool chain=(variety>=15.&&variety<20.)||(variety>=25.&&variety<30.);
  float q=chain?uv.x*sat(f):sat(f-(1.-uv.x)*wide);
  vec3 p=flight(q);
  vec3 D=normalize(flight(q+.004)-flight(q-.004)+vec3(.000001));
  vec3 X=rightOf(D),Y=cross(D,X);
  float offset=a3.y*3.+index*1.61;
  float turn=offset+q*(type==7.?15.:8.)-elapsed*4.4;
  float curve=4.*q*(1.-q);
  float radius=filament*(.045+.15*hash(index))*(type==7.?1.77:1.);
  p+=curve*radius*(cos(turn)*X+sin(turn)*Y);
  if(type==6.){
    float k=floor(elapsed*21.)*17.+floor(q*36.);
    p+=curve*(X*(hash(k+offset)-.5)+Y*(hash(k+offset+43.)-.5))*(.21+filament*.32);
  }
  float width=mix(.018,.138,thick)*a2.w*(type==6.?.84:type==7.?1.25:1.);
  vec3 dv=mat3(modelViewMatrix)*D;
  vec2 normal=normalize(vec2(-dv.y,dv.x)+vec2(.0001));
  vec4 mv=modelViewMatrix*vec4(p,1.);
  mv.xy+=normal*position.y*width*length(modelViewMatrix[0].xyz)*(.23+.77*uv.x);
  float alive=smoothstep(0.,.038,f)*(1.-smoothstep(1.,type==1.?1.54:1.42,f));
  if(chain)alive=max(alive,.73*smoothstep(0.,.13,f)*(1.-smoothstep(.71,.81,phase)));
  data=vec4(type,thick,alive,q);
  tile=vec2(uv.x,position.y);
  extra=vec4(offset,f,0.,0.);
  gl_Position=projectionMatrix*mv;
}
`
export const trailFragment=`
void main(){
  float d=abs(tile.y),k=data.y;
  float pulse=.68+.32*cos(data.w*42.-elapsed*28.+extra.x);
  float edge=(1.-smoothstep(.19,1.,d))*(.58+.42*pulse);
  float core=(1.-smoothstep(.013,.23,d))*k;
  float power=data.z*(.14+.86*smoothstep(.04,.77,tile.x));
  outputLight(mix(tint,bright,.38+pulse*.29)*(edge*(1.+k)+core*2.)+vec3(core),power*(edge+core));
}
`
const flightSparks=`float f=(phase-a0.w)/(a1.w-a0.w);
    float birth=a3.x/max(a3.w,1.);
    float age=(f-birth)*(a1.w-a0.w)*duration;
    vec3 scatter=vec3(sin(angle),cos(angle),z-.5);
    float flare=step(a3.x,.1);
    p=flight(mix(birth,sat(f),flare));
    p+=scatter*(.012+age*(.37+1.6*x))*(1.-flare);
    p.xz+=wind*age*age*(1.-flare);
    strength=step(0.,age)*(1.-smoothstep(.08,.51,age))*(1.-flare)
      +flare*step(0.,f)*(1.-smoothstep(.98,1.08,f));
    size=mix(.043+.054*z,(.36+.24*a2.w),flare);`

const impactSparks=`float hero=step(1.,a0.w),flare=step(a1.w,1.);
    float age=(phase-a1.y)*duration;
    float life=.31+z*.82+hero*.45;
    float f=sat(age/life);
    float az=TAU*z;
    vec3 dir=vec3(cos(angle)*cos(az),sin(angle),cos(angle)*sin(az));
    vec3 velocity=dir*(1.46+x*3.67)*(.46+a0.w*.79);
    if(a0.y<.37)velocity.y=abs(velocity.y)+1.;
    float drag=(1.-exp(-2.41*max(0.,age)))*.41;
    p=a0.xyz+velocity*drag*1.88*(1.-flare);
    p.y-=f*f*3.71*(1.-flare);
    p.xz+=wind*f*f*(1.-flare);
    size=(.034+.078*z)*(.94-.48*f)*(1.+hero*.24);
    stretch=1.+(1.-f)*5.7*x;
    twist=atan(velocity.y-5.73*f,velocity.x+.0001);
    strength=step(.0,age)*(1.-smoothstep(.27,1.,f))*smoothstep(-.04,.14,p.y);
    if(flare>.5){
      strength=step(0.,age)*exp(-age*6.4);
      size=1.32*(.24+a0.w);stretch=a1.w==0.?1.:4.56;
      twist=.141;
    }`

export const sparkVertex=`
void main(){
  float i=a3.z>.5?a3.x+a3.y*81.:a1.w+a2.y*127.;
  float x=hash(i),y=hash(i+83.),z=hash(i+209.);
  float angle=TAU*y;
  float strength=0.,size=.031,stretch=1.,twist=angle;
  vec3 p;
  if(a3.z>.5){
    ${flightSparks}
  }else if(a1.x<.5){
    float age=elapsed*(.28+z*.31)+y;
    float f=fract(age);
    float a=TAU*x+f*1.82;
    vec3 scatter=vec3(cos(a),sin(a),z-.5);
    p=a0.xyz+scatter*a0.w*(1.71-1.42*f);
    strength=smoothstep(a1.y,a1.y+.06,phase)*(1.-smoothstep(a1.z,a1.z+.09,phase))*sin(f*3.14159);
    size=.023+.064*z;
  }else if(a1.x>1.5){
    float age=(phase-a1.y)*duration;
    float f=sat(age/(1.59+.69*x));
    float reach=(.86+z*2.88)*(1.-exp(-4.3*max(age,0.)));
    p=a0.xyz+vec3(cos(angle),.64*x,sin(angle))*reach;
    p.xz+=wind*f*f*3.2;
    p.y+=f*.96;
    size=(.32+.77*z)*(.48+f);
    strength=step(0.,age)*smoothstep(0.,.17,age)*(1.-smoothstep(.21,.98,f))*.16;
  }else{
    ${impactSparks}
  }
  if(strength<.00001){gl_Position=vec4(-2.,-2.,0.,1.);return;}
  vec4 mv=modelViewMatrix*vec4(p,1.);
  mv.xy+=rot(-twist)*(position.xy*vec2(stretch,1./sqrt(stretch)))*size*length(modelViewMatrix[0].xyz);
  tile=position.xy;data=vec4(strength,size,x,z);extra.x=a3.z>.5?0.:a1.x;
  gl_Position=projectionMatrix*mv;
}
`
export const sparkFragment=`
void main(){
  if(extra.x>1.5){
    float w=atan(tile.y,tile.x+.001);
    float d=length(tile)+.072*sin(5.*w+elapsed*2.+4.*data.z)+.073*sin(11.*w+data.w*7.-elapsed)+.033*sin(27.*w);
    float a=peak(d-.59,9.)+.36*peak(d-.4,7.);
    outputLight(tint*.76+bright*.21,data.x*a*(1.-smoothstep(.77,1.,d)));
    return;
  }
  float d=length(tile),core=exp(-23.*d*d);
  float fog=peak(d,3.)*(1.-smoothstep(.58,1.,d));
  float point=peak(min(abs(tile.x),abs(tile.y)),42.)*(1.-smoothstep(.12,.83,d));
  float bloom=step(.71,data.y);
  vec3 col=mix(tint,bright,.19+.69*data.z);
  vec3 light=col*(1.22+core*2.7)+bright*(point+core)*1.47;
  outputLight(light,data.x*(core*.83+fog*.58+point*.31)*(1.-.39*bloom));
}
`
