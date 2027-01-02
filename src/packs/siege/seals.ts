export const sealVertex=`
void main(){
  float type=a1.x,tilt=a1.y,age=(phase-a1.z)*duration;
  float radius=a0.w;
  float fade=smoothstep(.0,.54,age)*(1.-smoothstep(a1.w-.021,a1.w+.163,phase));
  vec3 origin=a0.xyz;
  tile=position.xy*1.13;
  data=vec4(type,age,fade,a2.x);
  extra=vec4((phase-a2.z)*duration,(phase-a2.w)*duration,a2.y,a3.y);
  vec3 X=vec3(cos(tilt),0.,-sin(tilt)),Y=vec3(0.,1.,0.);
  if(type==1.){
    vec3 n=vec3(cos(tilt),sin(tilt),.31);
    n=normalize(n);
    X=rightOf(n);Y=normalize(cross(n,X));
    origin+=n*a3.x;
  }
  if(type==5.)origin+=cross(X,Y)*a3.x;
  if(type==3.||type==7.){X=vec3(1.,0.,0.);Y=vec3(0.,0.,1.);}
  if(type>=6.){
    float u=sat((phase-a1.z)/(a1.w-a1.z));
    data.z=step(0.,age)*(1.-smoothstep(.42,1.,u));
    data.w=u;
    if(type==6.||type==8.){
      float a=type==8.?1.21:.12;
      X=vec3(cos(a*.17),sin(a*.17),.01);Y=vec3(-sin(a*.17)*cos(a),cos(a),sin(a));
    }
    radius*=blastReach*(type==7.?6.13:type==8.?4.6:2.13)*(.15+.85*sqrt(u));
  }
  place(origin+(X*tile.x+Y*tile.y)*radius);
}
`
export const sealFragment=`
float radialTicks(vec2 p,float count,float center,float span){
  float angle=atan(p.y,p.x+.00001)*count/TAU;
  return band(fract(angle+.5)-.5,.053)*band(length(p)-center,span);
}
void main(){
  if(data.z<.002)discard;
  float type=data.x,age=data.y,fade=data.z;
  vec2 p=tile;
  float r=length(p);
  float a=atan(p.y,p.x+.00001);
  float edge=smoothstep(0.,.042,1.09-r);
  if(edge<=0.)discard;
  if(type>=6.){
    float u=data.w;
    float ripple=.018*sin(19.*a-4.*age)+.012*sin(a*37.+9.*age)+.006*sin(a*86.);
    float d=r-.911+ripple;
    float fronts=peak(d,103.)+peak(d+.091+.014*sin(31.*a),67.)*.31;
    float wake=peak(d+.077,12.)*(.54+.33*sin(49.*r+6.*a+sin(a*41.)*3.-21.*age));
    float rays=pow(.5+.5*cos(a*71.+sin(a*24.)*2.7),15.)*(1.-r);
    float blast=type==6.?peak(r,6.)*2.8*(1.-u):0.;
    float k=fronts+wake*.72+blast+rays*.63;
    if(type==7.){
      float cracks=abs(fract(a*3.018+.12*sin(14.*r+a*3.)+.064*sin(31.*r+a*9.))-.5);
      k+=peak(cracks*r,177.)*step(r,.93)*.94;
    }
    outputLight(tint*(.29+1.37*k)+bright*(blast+fronts)*.81,fade*edge*sat(k));
    return;
  }
  float burn=max(0.,extra.x);
  float pulse=step(0.,extra.x)*exp(-burn*2.16);
  float sweep=age*1.064+data.w*.12;
  float aperture=1.-smoothstep(.81,1.,r);
  float rim=peak(r-.973,79.)+peak(r-.923,103.)*.6+peak(r-.806,63.)*.38;
  float bands=radialTicks(rot(sweep*.13)*p,72.,.884,.044)+radialTicks(rot(-sweep*.12)*p,12.,.848,.111);
  float ink=0.,body=.1,mask=0.,flare=0.;
  float cooler=step(type,.2);
  vec3 base=mix(tint,vec3(.018,.54,.91),cooler*.69);
  float run=pow(.5+.5*sin(a*3.-sweep*4.),4.);
  vec2 z=rot(sweep*.22)*p;
  if(type==4.){
    float lens=a+1.29*log(r+.051)+sweep*1.07;
    float grain=pow(.5+.5*sin(lens*32.+sin(lens*7.)*3.+r*34.),4.);
    ink=grain*peak(r-.59,6.)*.73+peak(r-.475,61.)*1.89+peak(r-.479,12.)*.68;
    body=.36*step(.47,r);
    mask=.88;
    flare=pulse*(peak(r,.91)+peak(r-burn*2.2,36.));
  }else{
    // Rotary apertures, interlocking hand-cut teeth and engraved lettering.
    float fold=6.+mod(variety,5.);
    float w=(a+sweep*.19)*fold/TAU;
    vec2 cell=vec2(fract(w)-.5,r-.637);
    float glyph=abs(abs(cell.x)*.46+abs(cell.y)-.122);
    float x=cos(a*fold-sweep*.54);
    float rose=abs(r-(.469+.17*x));
    ink=band(glyph,.007)+.86*band(rose,.005)+.73*band(r-.32,.009)+.43*band(rose-.064,.006);
    ink+=radialTicks(z,30.,.42,.045);
    body=.16+.18*sin(12.*a+7.*r+sweep);
    mask=.34;
    if(type==5.){
      float spiral=r*.87-.2*sweep+a/TAU;
      ink+=pow(.5+.5*sin(spiral*31.416+sin(a*14.)),5.)*.46;
      mask=.92;body*=r;
    }
    if(type==1.)ink+=peak(r,9.)*(1.6+pow(.5+.5*cos(elapsed*3.),5.)*3.);
    if(type==2.)ink=ink*.81+peak(abs(z.x)+abs(z.y)-.53,52.)+.44*peak(r,4.);
    flare=pulse*(peak(r-burn*2.,29.)+peak(r,3.)*1.65);
  }
  float high=rim*(1.12+.63*run)+bands*.78+ink+flare;
  float light=(.41+body+high)*(.89+.11*run);
  vec3 albedo=mix(dark*.29,base,sat(light*.81))*(body+.27+high);
  if(type==4.&&r<.452)albedo*=.042;
  outputLight(albedo+bright*(max(0.,high-.63)*.81+flare),fade*edge*sat(aperture*mask+high));
}
`
