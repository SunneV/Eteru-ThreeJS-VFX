import * as T from 'three'
import {stream} from '../math.js'

// Longitude, latitude, angular radius (sine), distance, sunlight,
// atmosphere and the two ends of the galactic dust lane.
const worlds:[string,number,number,number,number,number[],number[],number[],number[]][]=[
  ['Ochre giant',.652,-.813,.306,1220,[-.76,.66,.05],[.6,.33,.13],[.019,.043,.19],[.24,.083,.05]],
  ['Cinder',-.063,-.742,.306,810,[.64,.72,-.39],[.84,.127,.025],[.019,.054,.12],[.36,.063,.029]],
  ['Ivory rings',.274,-.641,.166,990,[-.81,-.219,.68],[.46,.57,.72],[.17,.029,.21],[.058,.151,.22]],
  ['Blue eclipse',.757,-.082,.071,2040,[.84,.28,-.85],[.22,.55,1.],[.028,.051,.23],[.25,.04,.3]],
  ['Tidal coast',-.238,-.793,.337,900,[.71,.66,-.13],[.074,.44,.81],[.012,.119,.237],[.175,.035,.23]],
  ['Flaring sun',.08,-.132,.063,5000,[.87,.31,.12],[1.,.34,.075],[.029,.085,.131],[.31,.069,.084]]
]

export function panorama(seed){
  const next=stream(seed,329)
  const index=Math.floor(next()*worlds.length)
  const [name,azimuth,latitude,radius,distance,light,air,a,b]=worlds[index]
  const lon=azimuth+.094*(next()-.5),lat=latitude+.063*(next()-.5)
  const sy=Math.sin(lon),cy=Math.cos(lon),sp=Math.sin(lat),cp=Math.cos(lat)
  // Rotate a world ray into a right-handed frame centred on the planet.
  // Local +Z points back towards the observer. The plane of the rings,
  // sunlight and moon all share this coordinate system.
  const axes=new T.Matrix3().set(cy,0,sy, -sy*sp,cp,cy*sp, -sy*cp,-sp,cy*cp)
  const tilt=.17+.37*next(),opening=.28+.13*next()
  const slope=(next()>.5?1:-1)*(.21+.46*next())
  const vector=xyz=>({value:new T.Vector3(...xyz)})
  const uniforms={
    world:{value:index},axes:{value:axes},radius:{value:radius*(.94+.12*next())},
    depthScale:{value:1/distance},sunDir:{value:new T.Vector3(...light).normalize()},
    pole:{value:new T.Vector3(Math.sin(tilt),Math.cos(tilt),opening).normalize()},
    air:vector(air),tintA:vector(a),tintB:vector(b),
    galactic:{value:new T.Vector3(slope,.12+.17*next(),3.4+next()*1.5)}
  }
  const outward=axes.clone().transpose()
  const direction=new T.Vector3(0,0,-1).applyMatrix3(outward)
  const sun=index===3||index===5?direction.clone():uniforms.sunDir.value.clone().applyMatrix3(outward)
  return {name,uniforms,direction,sun}
}

// Distances in this shader use the orbital distance as one unit. Intersect
// the sphere and inclined ring plane separately so foreground arcs occlude
// the surface and the far side disappears behind the terminator.
export const orbitalLight=`
uniform int world;
uniform float radius,depthScale;
uniform mat3 axes;
uniform vec3 sunDir,pole,air,tintA,tintB,galactic;
const int GIANT=0,CINDER=1,RINGS=2,ECLIPSE=3,COAST=4,STAR=5;

float ringDust(float r){
  float t=smoothstep(1.19,1.26,r)*(1.-smoothstep(2.31,2.38,r));
  float gap=smoothstep(.011,.042,abs(r-1.837)) * smoothstep(.002,.012,abs(r-2.125));
  float strata=.5+.24*sin(142.*r)+.16*sin(68.*r)+.1*cos(324.*r);
  float thick=.8-.46*smoothstep(1.76,1.86,r)+.29*smoothstep(2.14,2.2,r);
  return t*gap*thick*(.7+.3*strata);
}

vec3 rings(vec3 base,vec3 eye,vec3 ray,float surface){
  float den=dot(ray,pole);
  if(abs(den)<.002)return base;
  float t=-dot(eye,pole)/den;
  if(t<=0.||t>=surface)return base;
  vec3 p=(eye+t*ray)/radius;
  float r=length(p);
  if(r<1.17||r>2.42)return base;
  float shade=dot(p,sunDir)<0.?smoothstep(.97,1.07,length(cross(p,sunDir))):1.;
  float line=exp(-abs(r-1.27)*170.)+exp(-abs(r-2.295)*197.);
  vec3 dust=mix(vec3(.29,.194,.113),vec3(.397,.367,.321),smoothstep(1.41,2.,r));
  dust+=(.13*line+.02*sin(r*351.))*vec3(1.,.88,.69);
  return mix(base,dust*mix(.068,.84,shade),ringDust(r));
}

vec3 bands(vec3 n,float light){
  float y=dot(n,pole);
  vec2 winds=vec2(dot(n,normalize(vec3(pole.y,-pole.x,0.))),y);
  vec2 p=winds*vec2(4.,12.)+vec2(time*.013,seed);
  vec2 cell=(winds-vec2(-.28,.27))*vec2(4.6,9.5);
  float whirl=exp(-dot(cell,cell));
  p+=vec2(.65*cell.y,-.92*cell.x)*whirl;
  float eddy=fbm(p);
  float k=31.*y+eddy*2.7+.62*noise(p*4.)+.91*whirl;
  float ribbon=.47+.27*cos(k)+.11*sin(k*2.17)+.18*eddy+.09*sin(k*4.04);
  vec3 color=mix(vec3(.095,.023,.011),vec3(.59,.36,.19),smoothstep(.13,.88,ribbon));
  color=mix(color,vec3(.29,.044,.008),whirl*.9);
  if(world==RINGS){
    color=mix(vec3(.033,.039,.096),vec3(.32,.425,.443),ribbon);
    float t=-y/dot(pole,sunDir);
    if(t>0.)light*=1.-.94*ringDust(length(n+t*sunDir));
  }
  return color*(.017+.69*light);
}

vec3 coast(vec3 n,float light){
  vec2 uv=vec2(n.x-.002*time,n.y*.92-n.z*.25)*8.6+seed;
  float drift=fbm(uv);
  float land=fbm(uv*1.63+drift*2.17);
  float shelf=smoothstep(.42,.64,land);
  vec3 water=mix(vec3(.004,.023,.093),vec3(.015,.237,.27),shelf);
  vec3 soil=mix(vec3(.04,.087,.068),vec3(.13,.165,.086),drift);
  vec3 ground=mix(water,soil,smoothstep(.592,.63,land));
  vec2 wind=uv*vec2(2.7,4.3)+drift*2.7+vec2(-.017*time,0.);
  float veil=.8*fbm(wind+vec2(land,drift)*1.13)+.2*noise(uv*16.5+land);
  float cloud=smoothstep(.49,.81,veil)*(.64+.36*noise(wind*4.2));
  vec3 base=mix(ground,vec3(.43,.577,.69),cloud);
  return base*(.055+.89*light);
}
`

export const celestialBody=`
vec3 crust(vec3 n,float light){
  vec2 p=vec2(n.x-.002*time,n.y-.49*n.z)*6.7+seed;
  float rough=fbm(p*2.7);
  float scar=fbm(p+.46*rough);
  float split=abs(scar-.507);
  float minor=abs(rough-.45);
  float ore=.31+.42*rough+.26*noise(p*14.);
  float heat=(.71+.27*sin(time*.8+scar*14.+rough*4.))*ore;
  float fissure=.88*exp(-split*116.)+.21*exp(-split*27.)+.22*exp(-minor*169.)*smoothstep(.59,.71,scar);
  vec3 stone=vec3(.11,.061,.062)*ore*light;
  vec3 lava=mix(vec3(.63,.024,.002),vec3(1.,.32,.016),smoothstep(.31,.82,fissure));
  return stone+lava*heat*fissure;
}

vec3 moon(vec3 base,vec3 eye,vec3 ray){
  vec3 o=eye-vec3(-.095+.0018*time,.395,.264);
  float along=-dot(o,ray);
  float dist=length(cross(ray,o));
  float r=.028;
  if(along<=0.||dist>=r)return base;
  vec3 n=normalize(o+(along-sqrt(max(.0,r*r-dist*dist)))*ray);
  float albedo=.35+.44*fbm(n.xy*4.1+seed);
  float lit=max(.0,dot(n,sunDir));
  vec3 rock=vec3(.265,.215,.165)*lit*albedo+vec3(.003,.004,.009);
  return mix(base,rock,smoothstep(.0,.0013,r-dist));
}

vec3 corona(vec3 base,vec3 ray,float d){
  float u=d/radius;
  float q=max(0.,u);
  float angle=atan(ray.y,ray.x+.00001);
  vec2 v=vec2(cos(angle),sin(angle));
  if(u>0.){
    float angleGlow=.69+.31*dot(v,sunDir.xy);
    base+=air*angleGlow*(.13*exp(-1.9*q)+.033*exp(-.51*q));
    if(world==STAR)base+=air*.042*exp(-abs(ray.y)*137.-abs(ray.x)*5.);
    if(q>1.45)return base;
    float jet=fbm(v*13.+.53*q+seed+time*.057);
    float rayGlow=pow(jet,3.)*exp(-q*3.1);
    float plume=fbm(v*6.+3.*q+seed-time*.09);
    float arch=length(ray.xy/radius-vec2(-.76,.66));
    float flare=exp(-abs(arch-.27+.105*(plume-.5))*83.);
    vec3 jets=air*(1.9*rayGlow+flare*.32)*angleGlow;
    return base+jets+air*exp(-q*17.)*(.54+.46*plume);
  }
  if(world==ECLIPSE){
    float dawn=pow(max(0.,dot(v,normalize(sunDir.xy))),12.);
    return vec3(.002,.004,.012)+air*(.21+.83*dawn)*exp(u*47.);
  }
  vec2 grain=ray.xy/radius*6.8+seed;
  float plasma=fbm(grain+time*.042);
  float cells=fbm(grain*3.9+plasma*2.);
  float temp=.26+.3*plasma+.23*cells+.21*sqrt(max(.0,-u));
  return vec3(.97,.31,.06)*temp+vec3(.24,.23,.093)*smoothstep(.55,.84,temp);
}

vec3 orbitLight(vec3 base,vec3 direction){
  vec3 eye=vec3(0.,0.,1.)+axes*cameraPosition*depthScale;
  vec3 ray=axes*direction;
  float along=-dot(eye,ray);
  if(along<=0.)return base;
  float dist=length(cross(ray,eye));
  float d=dist-radius;
  if(world==STAR||world==ECLIPSE)return corona(base,ray,d);
  float surface=1.e4;
  if(d<.093){
    float sun=.41+.59*max(.0,dot(sunDir.xy,normalize(ray.xy+.00001)));
    float haze=exp(-abs(d)*75.);
    if(d<0.){
      surface=along-sqrt(max(.0,radius*radius-dist*dist));
      vec3 n=normalize(eye+surface*ray);
      float light=max(.0,dot(n,sunDir));
      if(world==COAST)base=coast(n,light);
      else if(world==CINDER)base=crust(n,light);
      else base=bands(n,light);
      base+=air*sun*(.28*exp(d*26.)+.26*exp(d*235.));
    }
    base+=air*sun*haze*(d<0.?.21:.29);
  }
  if(world==RINGS)base=rings(base,eye,ray,surface);
  if(world==GIANT)base=moon(base,eye,ray);
  return base;
}
`
