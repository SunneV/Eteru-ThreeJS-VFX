import {landscapes} from './orrerySurfaces.js'

const screen=`
uniform vec2 viewSize;
uniform vec3 star;
uniform float clock;
varying vec2 tile;
vec4 clipPosition(vec2 center,vec2 offset){
  vec2 p=vec2(center.x,viewSize.y-center.y)+offset;
  return vec4(2.*p/viewSize-1.,0.,1.);
}`

const weather=`
uniform highp sampler3D grain;
uniform float clock,detail;
varying vec2 tile;
vec4 cells(vec3 p){
  return textureLod(grain,(p+.5)/32.,0.);
}
vec3 spin(vec3 p,float angle){
  float c=cos(angle),s=sin(angle);
  return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);
}`

const axial=`
varying vec4 season;
varying vec3 lightDir,air;
`

export const solarVertex=screen+`
void main(){
  tile=position.xy*2.35;
  gl_Position=clipPosition(star.xy,tile*star.z);
}`

export const bodyVertex=screen+axial+`
attribute vec4 body,axis,sky;
void main(){
  float id=body.w;
  float width=(id==1.||id==5.||id==7.)?1.77:1.24;
  tile=position.xy*vec2(width,1.24);
  mat2 tilt=mat2(axis.x,axis.y,-axis.y,axis.x);
  vec2 delta=vec2(star.x-body.x,body.y-star.y);
  vec2 radial=delta/max(.0001,length(delta));
  vec3 key=mix(vec3(radial,.46),vec3(-.69,.55,.72),sky.a);
  lightDir=normalize(vec3(transpose(tilt)*key.xy,key.z));
  season=vec4(id,cos(clock*axis.w),sin(clock*axis.w),axis.z);
  air=sky.rgb;
  gl_Position=clipPosition(body.xy,(tilt*tile)*body.z);
}`

export const globe=weather+axial+'float fineScale;\n'+landscapes+`
float band(float r,float begin,float end,float aa){
  return smoothstep(begin-aa,begin+aa,r)*(1.-smoothstep(end-aa,end+aa,r));
}
float dust(float r,int world,float aa){
  float strands=.83+.11*cos(55.*r)+.06*cos(135.*r)*(1.-smoothstep(.015,.05,aa));
  float belts;
  if(world==1)belts=.79*band(r,1.117,1.443,aa)+band(r,1.482,1.627,aa)+.61*band(r,1.658,1.695,aa);
  else if(world==5)belts=.39*band(r,1.14,1.248,aa)+band(r,1.29,1.444,aa)+.66*band(r,1.57,1.609,aa);
  else belts=.63*band(r,1.26,1.343,aa)+.82*band(r,1.407,1.483,aa)+.46*band(r,1.535,1.57,aa);
  return min(1.,belts*strands);
}

vec3 surface(int world,vec3 n,vec3 pole,float pixel,bool rings){
  float latitude=dot(n,pole);
  float z=dot(n,vec3(0.,-pole.z,pole.y));
  vec3 p=vec3(season.y*n.x+season.z*z,latitude,season.y*z-season.z*n.x);
  float incidence=dot(n,lightDir);
  float sunward=smoothstep(-.19,.28,incidence);
  float diffuse=pow(max(0.,(incidence+.065)/1.065),.75);
  vec3 glow,rock;
  if(rings)rock=storm(p,world,glow);
  else if(world==0||world==4){
    vec3 halfVector=normalize(lightDir+vec3(0.,0.,1.));
    float specular=pow(max(0.,dot(n,halfVector)),79.);
    rock=ocean(p,world,specular,sunward,glow);
  }else rock=terrain(p,world,glow);
  // Project the sphere toward the sun onto its own equatorial ring plane.
  float tilt=dot(lightDir,pole);
  if(rings&&abs(tilt)>.01){
    float travel=-latitude/tilt;
    if(travel>0.)diffuse*=1.-.94*dust(length(n+travel*lightDir),world,pixel);
  }
  vec3 key=vec3(1.,.945,.84)*diffuse*1.23;
  vec3 fill=vec3(.053,.081,.126)*(.59+.75*sunward);
  float limb=pow(1.-n.z,3.);
  return rock*(key+fill)+glow+air*(.021+.58*limb)*(.15+.85*sunward);
}

void main(){
  int world=int(floor(season.x+.5));
  bool rings=world==1||world==5||world==7;
  float pixel=length(dFdx(tile));
  fineScale=1.-smoothstep(.011,.051,pixel);
  float r=length(tile);
  vec3 pole=vec3(0.,sqrt(1.-season.w*season.w),season.w);
  vec3 plane=vec3(tile,-tile.y*pole.y/pole.z);
  float distanceToAxis=length(plane);
  if(r>1.22&&(!rings||distanceToAxis>1.75))discard;
  float z=sqrt(max(0.,1.-r*r));
  float aa=.63*pixel;
  float alpha=1.-smoothstep(1.-aa,1.+aa,r);
  float horizon=smoothstep(-.32,.81,dot(tile,lightDir.xy));
  float halo=exp(-max(0.,r-1.)*24.)*(.13+.55*horizon);
  vec3 color=air*(1.-alpha)*halo;
  if(alpha>0.)color+=surface(world,normalize(vec3(tile,z)),pole,pixel,rings)*alpha;
  alpha+=(1.-alpha)*halo;
  if(rings&&distanceToAxis>1.04&&distanceToAxis<1.77){
    float mass=dust(distanceToAxis,world,min(.085,.6*pixel/pole.z));
    if(plane.z<0.)mass*=1.-alpha;
    float eclipse=dot(plane,lightDir)<0.?smoothstep(.86,1.07,length(cross(plane,lightDir))):1.;
    vec3 ice=world==1?vec3(.96,.69,.38):world==5?vec3(.39,.61,.91):vec3(.66,.93,.8);
    vec3 ring=ice*(.38+.45*mass+.25*abs(dot(lightDir,pole)))*(.105+.895*eclipse);
    color=mix(color,ring,mass);
    alpha=mix(alpha,1.,mass);
  }
  gl_FragColor=vec4(color/max(.001,alpha),alpha);
}
`

export const photosphere=weather+`
// Dense incandescent loops rise between magnetic footpoints on the limb.
float loopArc(vec2 axis,float radius,float phase,float noise){
  vec2 foot=vec2(dot(tile,vec2(-axis.y,axis.x)),dot(tile,axis)-.987);
  foot.x+=.22*foot.y*sin(clock*.57+phase);
  float path=length(foot*vec2(1.38,1.));
  path+=.044*(noise-.5);
  radius*=1.+.14*sin(clock*.59+phase);
  float loop=exp(-abs(path-radius)*71.)+.48*exp(-abs(path-radius*.74)*85.);
  return loop*smoothstep(-.075,.012,foot.y)*(.29+noise);
}

void main(){
  float r=length(tile);
  float pixel=length(dFdx(tile));
  if(r>2.32)discard;
  vec2 azimuth=tile/max(.0001,r);
  float h=max(0.,r-1.);
  vec4 plume=cells(vec3(azimuth*8.6,clock*.15-h*2.7));
  vec4 strand=cells(vec3(azimuth*39.+plume.zy*1.6,clock*.29-h*6.2));
  float ray=.57*plume.x+.28*strand.g+.15*strand.r;
  float stream=exp(-h*(17.-13.*ray))*smoothstep(.31,.81,ray);
  float jets=exp(-h*12.)*pow(max(0.,strand.b+.5*plume.x),3.);
  float halo=exp(-h*3.67)*(.53+.33*plume.x);
  float eruption=loopArc(vec2(-.8,.6),.298,3.,strand.r)
    +loopArc(vec2(.6,-.8),.216,1.,strand.g)
    +loopArc(vec2(.28,.96),.172,4.,strand.b);
  float edge=exp(-abs(r-1.)*39.);
  float alpha=(halo+.86*stream+jets+.93*eruption+edge)*(1.-smoothstep(1.64,2.31,r));
  alpha=min(1.,alpha);
  vec3 flame=vec3(1.,.139,.017)*(.66+stream+.45*halo);
  flame+=vec3(1.,.49,.083)*(.33*jets+eruption+.84*edge);
  float disk=1.-smoothstep(1.-pixel*.6,1.+pixel*.6,r);
  vec3 color=flame*alpha*(1.-disk);
  if(disk>0.){
    vec3 n=vec3(tile,sqrt(max(0.,1.-r*r)));
    vec3 p=spin(n,clock*.059);
    vec4 cool=cells(p*3.+vec3(.11*clock,0.,0.));
    vec4 eddy=cells(p*9.+cool.gba*1.45+vec3(0.,0.,.11*clock));
    vec4 grit=cells(p*23.+eddy.gba*1.82+vec3(0.,clock*.25,0.));
    float high=detail>.5?cells(p*66.+grit.rbg*1.4+clock*.33).a:grit.b;
    float heat=.32*cool.x+.23*eddy.z+.29*grit.y+.16*high;
    float knots=smoothstep(.637,.82,heat);
    float spots=.74*smoothstep(.66,.79,.43*cool.g+.34*eddy.z+.23*grit.a);
    float granules=smoothstep(.16,.735,heat+.106*(n.z-.5));
    vec3 surface=mix(vec3(.82,.101,.006),vec3(1.4,.874,.31),granules);
    surface+=vec3(1.,.84,.56)*(1.23*knots+.16*high);
    surface*=1.-spots;
    surface+=vec3(1.,.41,.039)*(.48*edge+eruption);
    color+=surface*disk;
  }
  alpha=mix(alpha,1.,disk);
  gl_FragColor=vec4(color/max(.001,alpha),alpha);
}`
