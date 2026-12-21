import {STUDIO_FLOOR_Y} from '../engine/soundstage.js'
import {craterBindings} from './craters.js'
import {districtGround} from './trail.js'
import {TRACK_SPAN} from './tracks.js'

export const TILE_CELLS=16
export const ROOT_GAP=.072
// In two consecutive rows the coarser sheet owns every other root
// in the first row. Pack the remaining three quarters consecutively.
const PAIR=TILE_CELLS+TILE_CELLS/2
export const PACKED_ROOTS=PAIR*TILE_CELLS/2
// Wind over the meadow and the flow of the mist, shared with the grove.
export const winds=`
  #ifdef MIST_FLOW
    uniform sampler2D older,newer,mistLights;
    uniform vec2 uShift,uOrigin;
    uniform float span,layers,cells,phase,lightsOn;
    vec2 sampleRoot(vec2 uv){
      vec2 safe=clamp(uv,vec2(.5/cells),vec2(1.-.5/cells));
      return vec2(safe.x,safe.y/layers);
    }
  #endif
  void airAt(vec2 p,float t,float drift,out vec2 wind,out vec3 glow){
    float gust=sin(dot(p,vec2(.82,-.63))-t*1.73+drift*4.);
    wind=vec2(.11+.13*gust,.084*cos(t*1.6+p.x*.72+drift*3.));
    glow=vec3(0.);
    #ifdef MIST_FLOW
      vec2 uv=(p-uOrigin)/span+.5;
      float inside=1.-smoothstep(.42,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
      vec2 st=sampleRoot(uv);
      vec2 air=mix(texture2D(older,sampleRoot(uv+uShift/cells)),texture2D(newer,st),phase).xy;
      wind+=inside*air*.29;
      if(lightsOn>.5)glow=texture2D(mistLights,st).rgb*inside;
    #endif
  }`

export const grassVertex=`
  attribute vec4 tileOrigin;
  uniform vec2 center;
  uniform vec3 light;
  uniform sampler2D contactField;
  uniform float seconds,dusk,lodScale;
  varying vec3 pigment;
  ${craterBindings}
  ${districtGround}
  ${winds}

  float regrowth(vec2 p){
    float height=1.;
    for(int i=0;i<openingCount;i++){
      vec4 site=openings[i];
      vec2 d=p-site.xy;
      height=min(height,smoothstep(site.z*1.11,site.z*2.15,dot(d,d)));
    }
    return height;
  }

  void main(){
    gl_Position=vec4(3.,3.,3.,1.);
    pigment=vec3(0.);
    // Each coarser sheet owns an exact subset of the fine lattice.
    // Thinning never moves a surviving root, even on a diagonal tile seam.
    float gridStep=tileOrigin.z,clipRadius=tileOrigin.w;
    #ifdef PACKED_ROOTS
      int i=gl_InstanceID%${PACKED_ROOTS};
      int col=i%${PAIR};
      bool first=col<${TILE_CELLS/2};
      vec2 local=vec2(first?col*2+1:col-${TILE_CELLS/2},(i/${PAIR})*2+(first?0:1));
    #else
      int i=gl_InstanceID%${TILE_CELLS*TILE_CELLS};
      vec2 local=vec2(i%${TILE_CELLS},i/${TILE_CELLS});
      if(gridStep<8.&&mod(local.x,2.)+mod(local.y,2.)<.5)return;
    #endif
    vec2 cell=(tileOrigin.xy+local)*gridStep;
    float rnd=hash(cell+vec2(.52,1.97));
    float rnd2=hash(cell.yx+vec2(4.09,.77));
    vec2 p=(cell+.5+vec2(rnd-.5,rnd2-.5)*.98)*${ROOT_GAP};
    vec2 rel=p-center;
    float radius=length(rel);
    // Stagger the transition between neighbours so movement never reveals
    // a circular band of blades growing out of the ground together.
    float fade=1.-smoothstep(.59+.14*rnd,.91+.09*rnd2,radius/clipRadius);
    if(fade<.008||dot(p,p)<2.78)return;
    float patchiness=noise(p*.56);
    float fringe=noise(p*3.6);
    float garden=meadowCover(p,trailDistance(p),patchiness,fringe);
    float live=regrowth(p);
    if(garden*live<.088+rnd2*.18)return;

    // Short blue fescue, curling jade sedge, silvery rushes and scattered
    // amber seed heads. Adjacent roots share soil, never an identical pose.
    float chaos=fract(rnd*19.77+rnd2*8.01);
    float biome=patchiness*.62+fringe*.24+chaos*.14;
    float sedge=smoothstep(.29,.49,biome);
    float reed=smoothstep(.54,.75,biome);
    float plume=step(.957,chaos)*smoothstep(.4,.6,biome);
    float height=(.164+.168*sedge+.241*reed+.15*plume)*(.61+.73*rnd);
    height*=sqrt(fade)*live*sqrt(garden);
    if(height<.016)return;
    float width=(.019+.013*sedge-.012*reed)*(.61+.67*rnd2);
    width*=mix(1.,2.34,smoothstep(5.,25.,radius))*lodScale*fade;
    // The tips find light above the dark root layer. Width is preserved
    // as blades flex, so an impact reads as a change of direction.
    vec2 wind;
    vec3 glow;
    airAt(p,seconds,patchiness,wind,glow);
    vec4 mark=texture2D(contactField,p/${TRACK_SPAN}.);
    float near=1.-smoothstep(13.6,15.9,max(abs(rel.x),abs(rel.y)));
    float flattening=smoothstep(.03,.89,mark.b)*near;
    vec2 footprint=(mark.rg*2.-1.)*flattening;
    float a=6.2831853*fract(7.23*rnd+4.57*rnd2);
    vec2 natural=vec2(cos(a),sin(a));
    vec2 tilt=wind*(.81+reed*.28)+natural*(.15+.28*chaos);
    tilt=mix(tilt,2.9*footprint+.13*wind,flattening);
    float lean=length(tilt);
    vec2 heading=tilt/max(.001,lean);
    float curve=position.y;
    float bend=min(1.49,atan(lean*1.23)+flattening*.16);
    float theta=bend*(.36+.64*curve);
    float up=cos(theta)*curve*(1.-flattening*.46);
    float reach=sin(theta)*curve;
    vec3 world=vec3(p.x,${STUDIO_FLOOR_Y},p.y);
    world.xz+=heading*reach*height;
    world.y+=up*height;
    vec2 toEye=normalize(cameraPosition.xz-p+vec2(.0001));
    vec2 side=vec2(-toEye.y,toEye.x);
    side=normalize(side+natural*(.41+curve*.28));
    float seedHead=smoothstep(.71,.81,curve)*plume;
    float taper=mix(1.-curve*.83,.52+seedHead*.83,plume);
    world.xz+=position.x*width*taper*side;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);

    vec3 root=mix(vec3(.045,.075,.075),vec3(.009,.025,.023),garden);
    root*=.81+.34*patchiness;
    vec3 tip=mix(vec3(.051,.242,.212),vec3(.128,.321,.156),sedge);
    tip=mix(tip,vec3(.271,.375,.182),reed);
    tip=mix(tip,vec3(.73,.41,.13),seedHead);
    float face=.74+.25*dot(side,vec2(.8,-.6))+.18*position.x;
    float sparkle=pow(max(0.,dot(natural,vec2(.71,-.7))),8.);
    float sun=(.66+.46*chaos+.53*patchiness)*face;
    vec3 blade=mix(root,tip*sun,pow(curve,1.23));
    blade*=mix(vec3(.77,.96,1.),vec3(1.18,.62,.85),dusk);
    blade+=vec3(.11,.18,.17)*sparkle*pow(curve,4.);
    blade+=light*(.045/(1.+radius*radius));
    blade+=(glow/(1.+glow*.53))*(.084+curve*.35);
    blade*=mix(.48,1.,live)*(1.-.65*flattening-.23*mark.a*near);
    pigment=mix(blade,vec3(.02,.044,.063),smoothstep(18.,44.,radius));
  }`

export const grassFragment=`
  varying vec3 pigment;
  void main(){gl_FragColor=vec4(pigment,1.);}
`
