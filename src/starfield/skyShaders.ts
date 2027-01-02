export const screen=`
varying vec2 vUv;
void main(){
  vUv=position.xy*.5+.5;
  gl_Position=vec4(position.xy,1.,1.);
}`

// Four independent noises per texture fetch. A change of basis at each
// octave keeps the filaments from lining up with the grain lattice.
const medium=`
varying vec2 vUv;
uniform sampler2D grain;
uniform float seed;
vec4 field(vec2 p){
  vec2 q=fract(p);
  return texture2D(grain,(floor(p)+q*q*(3.-2.*q)+.5)/256.);
}
vec4 clouds(vec2 p){
  mat2 m=mat2(1.61,1.31,-1.31,1.61);
  vec4 a=.465*field(p);
  p=m*p+43.;
  a+=.255*field(p);
  p=m*p+22.;
  a+=.14*field(p);
  p=m*p+12.;
  a+=.08*field(p);
  return a+.06*field(m*p);
}
`
export const galaxy=medium+`
uniform vec3 gas,fire;

vec3 stars(vec2 p,float width,float chance){
  vec2 tile=floor(p);
  vec4 k=texture2D(grain,(tile+floor(tile/256.)*37.+.5)/256.);
  vec2 v=fract(p)-(.12+.76*k.xy);
  float r=dot(v,v)*width;
  float flux=step(chance,k.z)*(.045+.955*pow(k.w,7.));
  float point=exp(-r)+.06*exp(-r*.145);
  float halo=exp(-abs(v.x*v.y)*width)*exp(-r*.065);
  return mix(vec3(.48,.73,1.),vec3(1.,.82,.58),k.x)*flux*(point+.064*halo*step(.96,k.w));
}

void main(){
  vec2 q=(vUv-.5)*vec2(2.22,1.11);
  vec2 start=vec2(14.7*seed,57.3-seed*7.9);
  float slope=.35*sin(seed*1.35),width=.54+.25*cos(seed*1.28);
  vec2 p=vec2(q.x,q.y-q.x*slope);
  vec4 drift=clouds(p*2.7+start);
  vec4 rift=clouds(p*vec2(3.9,6.1)+start+2.9*drift.rg);
  vec4 billows=clouds(p*vec2(9.4,11.8)+5.*rift.gr+start);
  vec4 grainy=clouds(p*51.+start+10.*rift.rb+3.1*billows.gr);
  float y=p.y+.1*sin(p.x*3.1+seed)+.43*(drift.r-.5)+.19*(rift.g-.5);
  float band=exp(-y*y*(18.+width*27.));
  float wide=exp(-y*y*6.2);
  float pool=.52+.48*sin(p.x*5.+seed*.62);
  float n=.47*rift.r+.34*billows.r+.19*grainy.g;
  float cavity=smoothstep(.35,.68,.66*drift.a+.34*rift.a);
  float front=smoothstep(.31,.74,n)*(.39+.61*wide);
  float curl=.36*drift.g+.36*rift.g+.2*billows.b+.08*grainy.a;
  float ridge=exp(-abs(curl-.51)*34.);
  float light=band*(.08+.68*front)*(.34+.68*pool);
  float shock=light*ridge*pow(.54+grainy.a,2.);
  vec3 core=mix(gas,fire,smoothstep(.32,.68,drift.b+.39*(rift.b-.5)));
  vec3 cold=mix(gas,vec3(.11,.18,.28),.3);
  vec3 sky=vec3(.0013,.0021,.0049)+cold*(.012+.036*wide)*front;
  sky+=cold*(.03+.29*light)*wide*(.25+rift.b);
  sky+=core*(.013+.41*light)*front*(.31+.8*cavity);
  sky+=mix(core,vec3(.85,.89,1.),.18)*(shock*.37+.11*light)*(.35+billows.r);
  // A cool absorbing ribbon crosses the brighter ion front. Pinpoint
  // stars behind that ribbon dim with the gas, nearer stars stay clear.
  float dust=.49*rift.a+.28*billows.g+.16*grainy.r+.07*grainy.b;
  float shadow=smoothstep(.36,.65,dust)*(.63+.37*wide);
  sky+=stars(q*164.+start,74.,.72)*(.11+.42*band);
  sky+=stars(q*91.-start,163.,.82)*.58;
  sky*=1.-.91*shadow;
  sky+=core*exp(-34.*abs(dust-.42))*(.006+.064*light)*billows.g;
  // Backlight a small window through the dust, well clear of the bridge.
  float x=.595+.11*sin(seed*4.5);
  vec2 star=q-vec2(x,x*slope-.1*sin(x*3.1+seed)+.056*sin(4.3*seed));
  float d=length(star);
  vec3 color=mix(fire,vec3(.82,.88,1.),.66);
  float glare=.18*exp(-d*113.)+.98*exp(-d*576.);
  glare+=.058*exp(-1120.*abs(star.y)-36.*abs(star.x));
  sky+=color*(glare+exp(-d*19.)*(.009+.21*front)*(1.-shadow));
  sky+=core*exp(-d*6.5)*(.21*ridge+.095*light)*(1.-shadow);
  float nearStar=stars(q*43.+start,390.,.79).g;
  gl_FragColor=vec4(sqrt(sky),sqrt(nearStar));
}`

export const planet=medium+`
uniform float opening;
uniform int regime;
uniform vec3 water,land,air,sun;

float density(float r){
  float inner=smoothstep(1.158,1.34,r)*(1.-smoothstep(1.79,1.83,r));
  float outer=smoothstep(1.87,1.9,r)*(1.-smoothstep(2.07,2.13,r));
  float farRing=smoothstep(2.15,2.16,r)*(1.-smoothstep(2.173,2.19,r));
  float gap=smoothstep(.002,.011,abs(r-1.534))*smoothstep(.006,.016,abs(r-2.034));
  float line=.53+.19*sin(617.*r)+.13*cos(93.*r)+.15*sin(222.*r);
  float grains=field(vec2(211.*r,24.*seed)).r;
  float gapCenter=1.38+.29*fract(seed*.614);
  float split=smoothstep(.011,.026,abs(r-gapCenter));
  float streak=.36+.41*line+.34*grains;
  float mass=.66*inner+.36*outer+.25*farRing;
  if(regime==0){
    mass*=mix(.53,1.,smoothstep(1.46,1.52,r));
    mass+=.24*exp(-abs(r-1.339)*84.);
  }else if(regime==2){
    mass*=.24+.77*smoothstep(1.57,1.68,r);
    mass+=.38*exp(-abs(r-1.236)*114.);
  }else if(regime==3){
    mass*=.08+.79*exp(-abs(r-1.73)*17.);
    mass+=.26*exp(-abs(r-2.17)*138.);
  }
  float belt=seed==3.||seed==6.?.16:seed==1.? .57:1.;
  return mass*gap*streak*split*belt;
}

vec3 storm(vec3 n,float latitude,vec2 start){
  float h=latitude;
  vec2 q=vec2(n.x,h);
  vec2 cell=(q-vec2(.43,.11*cos(seed*2.9)))*vec2(4.5,9.3);
  float eye=exp(-dot(cell,cell));
  vec2 v=q*vec2(4.6,17.)+vec2(cell.y,-cell.x)*eye*1.14+start;
  vec4 a=clouds(v);
  vec4 b=clouds(v*vec2(2.4,4.7)+a.xy*2.6);
  float shear=26.*h+3.1*(a.x-.5)+.78*b.z+eye*2.7;
  float zone=.48+.15*sin(shear)+.08*cos(4.1*shear)+.25*(a.y-.5)+.51*(b.r-.5);
  zone+=.08*sin(shear*2.13)+.043*sin(230.*h+6.*b.g);
  vec3 color=mix(water,land,smoothstep(.1,.84,zone));
  float highCloud=smoothstep(.51,.89,b.z+.27*(a.a-.5))*smoothstep(.41,.69,zone);
  color=mix(color,air,.28*highCloud);
  color=mix(color,water,.84*eye);
  float wall=exp(-abs(length(cell)+.21*b.b-.91)*12.);
  color+=mix(land,air,.38)*wall*(.11+.17*a.x);
  return color*(.74+.39*b.w);
}

vec3 continent(vec3 n,float latitude,float direct,vec2 start){
  vec2 q=vec2(n.x-.42*n.z,n.y+.29*n.z)*6.8+start;
  vec4 low=clouds(q*.82);
  vec4 folds=clouds(q*1.8+low.gb*3.);
  vec4 rock=clouds(q*9.+folds.ra*4.);
  vec4 grit=field(q*44.+rock.xy*2.);
  float relief=.38*low.g+.42*folds.r+.16*rock.r+.04*grit.b;
  float shore=abs(relief-.506);
  float bank=smoothstep(.5,.519,relief);
  float ice=smoothstep(.73,.98,abs(latitude)+.16*(folds.g-.48));
  float textureLight=.48+.57*rock.b+.15*grit.r;
  if(regime==3){
    float veins=.79*folds.a+.16*rock.r+.05*grit.a;
    float fissure=exp(-abs(veins-.52)*164.)*smoothstep(.34,.59,low.r);
    float seam=exp(-shore*137.);
    float crater=exp(-shore*22.)*(.08+.23*rock.g)*smoothstep(.25,.68,low.g);
    float lava=(fissure+.78*seam)*(.15+.81*grit.g)+crater;
    vec3 surface=mix(water,land,bank*.55)*textureLight*max(direct,.012);
    return surface+vec3(1.,.165,.019)*lava*(.53+.47*rock.g);
  }
  vec3 soil=mix(water,land,.35+.44*folds.g+.21*low.a)*textureLight;
  vec3 ocean=water*(.63+.59*folds.b);
  ocean+=air*.18*exp(-42.*shore);
  // Shallow continental shelves reflect green light through clear water.
  ocean+=vec3(.012,.139,.108)*exp(-shore*95.)*(.45+.73*folds.a);
  float glint=max(0.,dot(n,normalize(sun+vec3(0.,0.,1.))));
  ocean+=vec3(.69,.78,.9)*pow(glint,154.)*.48;
  if(regime==2){
    float cliff=exp(-abs(folds.g-.556)*67.);
    float strata=sin(187.*relief+19.*folds.b);
    soil=land*textureLight*(.54+.43*folds.g+.074*strata-.31*cliff);
    ocean=water*textureLight;
    bank=smoothstep(.26,.65,relief)-.28*exp(-abs(rock.r-.47)*21.);
  }
  vec3 rockColor=mix(ocean,soil,clamp(bank,0.,1.));
  rockColor=mix(rockColor,vec3(.8,.86,.89),ice);
  vec2 wind=vec2(n.x*.72+.16*n.z,latitude)*vec2(14.,21.)+low.rb*3.+start;
  vec4 storm=clouds(wind+folds.gb*1.76);
  float mist=smoothstep(.476,.741,.57*storm.r+.21*storm.g+.17*rock.r+.05*grit.a);
  mist*=regime==2?.31:.89;
  vec3 pigment=mix(rockColor,vec3(.68,.77,.83)*(.75+.42*storm.b),mist);
  float city=smoothstep(.78,.97,grit.g)*exp(-shore*52.)*smoothstep(.41,.63,folds.a);
  vec3 night=vec3(1.,.49,.136)*city*.61*(1.-mist)*(1.-smoothstep(-.2,.15,direct));
  if(regime==0){
    float shell=abs(latitude)-.741+.083*(low.a-.5)+.023*(folds.g-.5);
    float aurora=exp(-abs(shell)*74.)*(.48+.52*grit.b)*smoothstep(.23,.71,folds.b);
    night+=mix(air,vec3(.063,.95,.49),.59)*aurora*.21*(1.-smoothstep(-.24,.23,direct));
  }
  return pigment*max(.007,direct)+night;
}

void main(){
  vec2 p=(vUv-.5)*vec2(4.65,2.65);
  float radial=length(p),edge=radial-1.;
  float cosine=sqrt(1.-opening*opening);
  vec3 pole=vec3(0.,cosine,opening);
  vec3 ray=vec3(p.x,p.y,-p.y*cosine/opening);
  float r=length(ray);
  if(edge>.39&&r>2.19){gl_FragColor=vec4(0.);return;}
  vec3 color=vec3(0.);
  float coverage=0.,surface=-100.;
  float horizon=max(0.,dot(normalize(p+.00001),sun.xy));
  if(edge<.003){
    surface=sqrt(max(0.,1.-radial*radial));
    vec3 n=normalize(vec3(p,surface));
    float latitude=dot(n,pole);
    float direct=dot(n,sun);
    float distanceToRing=-latitude/dot(sun,pole);
    float shade=distanceToRing>0.?density(length(n+sun*distanceToRing)):0.;
    vec2 start=vec2(seed*5.31,8.5*seed);
    if(regime==1)color=storm(n,latitude,start)*max(.011,direct);
    else color=continent(n,latitude,direct,start);
    float dayShade=1.-.94*shade;
    color*=dayShade;
    color+=air*(.01+.63*horizon)*exp(edge*29.)*dayShade;
    coverage=1.-smoothstep(-.002,.002,edge);
    color=(color+vec3(.0011,.0019,.0038))*coverage;
  }
  // Thin hot edge over a much deeper, cooler scattering layer.
  float glow=exp(-abs(edge)*187.)+.23*exp(-abs(edge)*49.);
  vec3 rim=mix(air,vec3(.87,.94,1.),.38);
  color+=rim*(.065+1.23*horizon)*glow;
  color+=air*(.004+.063*horizon)*exp(-abs(edge)*34.);
  // Trace the foreground ring plane separately from the surface. The
  // planet eclipses its back arc and blocks sunlight on the opposite rim.
  if(r>1.15&&r<2.2&&ray.z>surface){
    float shadow=dot(ray,sun)<0.?smoothstep(.967,1.056,length(cross(ray,sun))):1.;
    float mass=density(r);
    float heat=smoothstep(1.21,1.84,r);
    vec3 dust=mix(mix(land,vec3(.46,.37,.27),.7),vec3(.54,.51,.47),heat);
    dust=mix(dust,air,regime==3?.58:.29);
    dust*=.45+.4*field(vec2(r*71.,11.*seed)).g;
    dust+=vec3(.81,.76,.61)*(.24*exp(-abs(r-1.792)*246.)+.11*exp(-abs(r-2.105)*279.));
    // Broken grazing light on the far sweep of the dust belt. The
    // narrower gaps remain legible on a small, grazing arc.
    vec2 radialDir=normalize(vec2(ray.x,ray.y/opening));
    float path=dot(radialDir,normalize(vec2(sun.x,sun.y)));
    float forward=pow(max(0.,dot(radialDir,vec2(.65,-.76))),6.);
    float ice=.4+.53*smoothstep(-.5,.9,path)+.3*forward;
    color=mix(color,dust*(.012+.52*shadow*ice),mass);
    coverage+=mass*(1.-coverage);
  }
  vec2 light=normalize(sun.xy);
  vec2 flare=p-light*1.012;
  float sunDist=length(flare);
  float limit=(1.-smoothstep(1.13,1.31,abs(p.y)))*(1.-smoothstep(.24,.388,edge));
  float scatter=exp(-abs(edge)*8.);
  float intensity=.22+.78*max(0.,dot(p,light));
  vec3 halo=mix(air,vec3(.54,.72,1.),.16);
  color+=halo*scatter*.096*intensity*limit;
  float flick=exp(-sunDist*7.);
  float rayBloom=exp(-abs(flare.y)*228.-abs(flare.x)*3.6);
  color+=mix(halo,vec3(.95,.88,.79),.35)*(.61*flick+.18*rayBloom)*limit;
  color+=vec3(1.,.94,.83)*(.95*exp(-sunDist*43.)+1.9*exp(-sunDist*167.));
  gl_FragColor=vec4(sqrt(max(color,vec3(0.))),coverage);
}`

export const composite=`
varying vec2 vUv;
uniform sampler2D galaxyMap,worldMap;
uniform vec2 roll,offset;
uniform float aspect,clock;
uniform int mode;
uniform mat4 horizon;
uniform vec4 orbit;

// Crossfade a short overlap at each meridian of the baked panorama.
// Whole turns line up exactly, even when the camera rolls past north.
vec4 heavens(vec3 ray){
  float lon=atan(ray.z,ray.x);
  float lat=asin(clamp(ray.y,-1.,1.));
  float u=fract(lon*.636619772+.5);
  float v=.5+(lat+.235)*1.12-.065*sin(lon*3.);
  vec2 p=vec2(u*.88,abs(fract(.5*v+.5)*2.-1.));
  vec4 light=texture2D(galaxyMap,p);
  if(u<.1364)light=mix(texture2D(galaxyMap,p+vec2(.88,0.)),light,smoothstep(0.,.1363,u));
  return light*(1.-.52*smoothstep(.45,1.3,abs(lat+.235)));
}
void main(){
  vec2 scale=vec2(aspect,1.);
  vec2 q=(vUv-.5)*scale;
  vec2 chart=q/max(1.,aspect/2.1);
  vec2 motion=offset+.25*vec2(sin(clock*.052),cos(clock*.068));
  vec2 uv=chart/vec2(2.22,1.11)+.5;
  vec3 ray=normalize((horizon*vec4(vUv*2.-1.,1.,1.)).xyz);
  vec4 nebula=mode==1?heavens(ray):texture2D(galaxyMap,uv+motion*vec2(.006,.011));
  vec3 fog=nebula.rgb;
  float stars=mode==1?nebula.a:texture2D(galaxyMap,uv+motion*vec2(.013,.026)).a;
  float flicker=.95+.05*sin(clock*1.25+dot(uv,vec2(133.,258.)));
  vec3 sky=fog*fog+vec3(.91,.97,1.)*stars*stars*flicker;
  float focus=exp(-dot(q,q)*8.);
  float vignette=1.-.56*dot(vUv-.5,vUv-.5);
  // The lens in port is offset to leave room for the systems panel.
  // Keep the nebula outside the silhouette of the raised ship.
  float wide=smoothstep(.58,.98,aspect);
  vec2 dock=mix(vec2(.5,.71),vec2(.36,.5),wide);
  vec2 bridge=(vUv-dock)*vec2(.88,1.04);
  float clear=smoothstep(.038,.302,length(bridge));
  sky*=mode==2?.28:mode==1?.65-.38*focus:.24+.97*clear;
  if(mode!=2){
    bool battle=mode==1;
    vec2 harbor=mix(vec2(.071,.649),vec2(.033,.421),wide);
    vec2 center=battle?vec2(.934,.936):harbor+vec2(0.,.03*roll.y);
    float radius=battle?.203*clamp(aspect*.72,.52,1.05):min(.241,.187*aspect);
    vec2 p=((vUv-center)*scale+motion*.041)/radius;
    if(battle){
      vec3 along=normalize(orbit.xyz);
      vec3 east=normalize(vec3(-along.z,0.,along.x));
      vec3 north=cross(east,along);
      float facing=dot(ray,along);
      p=facing>.67?vec2(-dot(ray,east),dot(ray,north))/(orbit.w*facing):vec2(4.);
    }
    vec2 local=mat2(roll.x,-roll.y,roll.y,roll.x)*p;
    vec2 worldUV=local/vec2(4.65,2.65)+.5;
    if(all(lessThan(abs(worldUV-.5),vec2(.5)))){
      vec4 world=texture2D(worldMap,worldUV);
      // A foreground dust lane catches the ring as it passes behind
      // the ship. Keep the sky visible through the gaps between bands.
      float belt=smoothstep(.993,1.078,length(local));
      float shade=mix(.78,.16+.52*clear,belt);
      float transmission=battle?1.:mix(1.,.65+.35*clear,belt);
      sky=sky*(1.-world.a*transmission)+world.rgb*world.rgb*(battle?.69:shade)*transmission;
    }
  }
  gl_FragColor=vec4(sky*vignette,1.);
}`
