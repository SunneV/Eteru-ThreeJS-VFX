import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {STUDIO_FLOOR_Y} from '../engine/soundstage.js'
import {districtGround} from './trail.js'
import {createImpactTerrain,floorCuts} from './craters.js'

const vertex=`
  varying vec2 floorXZ;
  uniform float focus;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    floorXZ=focus>.5?position.xz:world.xz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`
const fragment=`
  varying vec2 floorXZ;
  uniform vec2 center,medallions;
  uniform vec3 light;
  uniform float focus,detail,dusk;
  ${floorCuts}
  ${districtGround}

  float ring(float dist,float edge,float width,float blur){
    return 1.-smoothstep(width,width+blur,abs(dist-edge));
  }

  // Brass inlay on the ceremonial dais, worn away in patches elsewhere.
  float inlay(vec2 p,float d,float blur){
    float a=atan(p.y,p.x);
    vec2 ray=vec2(cos(a),sin(a));
    float star=max(max(abs(ray.x),abs(ray.y)),.707107*(abs(ray.x)+abs(ray.y)));
    float spokes=abs(sin(a*24.));
    float rim=ring(d,1.66,.018,blur)+ring(d,1.76,.009,blur);
    rim+=ring(d,1.24,.012,blur)+ring(d*star,1.17,.014,blur);
    rim+=ring(d,1.43,.128,blur)*(1.-smoothstep(.043,.12+blur,spokes));
    rim+=ring(abs(d-1.44)+abs(sin(a*4.))*.39,.18,.018,blur);
    return rim;
  }

  void main(){
    vec2 p=floorXZ;
    // The local floor turns with the hall. Use the closest brass seal
    // for the contact shadow, leaving the stone grain continuous.
    vec2 sealPoint=p;
    if(focus>.5){
      vec2 a=p-vec2(medallions.x,-medallions.x);
      vec2 b=p-vec2(medallions.y,-medallions.y);
      sealPoint=dot(a,a)<dot(b,b)?a:b;
    }
    float dist=length(center-sealPoint);
    float pixels=length(fwidth(p));
    float ash=groundDamage(p);
    float relief=fbm(p*.48);
    vec2 tile=p*vec2(.75,1.125);
    tile.x+=mod(floor(tile.y),2.)*.5;
    float seed=hash(floor(tile));
    vec2 f=abs(fract(tile)-.5);
    float cut=.5-max(max(f.x,f.y),.52*(f.x+f.y));
    float vein=noise(p*6.);
    cut-=(vein-.38)*.033;
    float edge=smoothstep(.002,.016+pixels,cut);
    float bevel=ring(cut,.037,.006,pixels);
    float wet=pow(smoothstep(.26,.9,relief),2.);
    float dust=detail>0.?fbm(p*13.):vein;
    float height=.65+seed*.32+relief*.34+dust*.25;
    vec3 slate=mix(vec3(.016,.022,.037),vec3(.039,.075,.082),relief);
    vec3 col=slate*height*(.45+.55*edge)+bevel*vec3(.011,.017,.024);
    col+=mix(vec3(.017,.041,.067),vec3(.021,.062,.059),vein)*wet;
    col*=.81+.19*smoothstep(-.4,.8,cos(.24*p.x+.17*p.y+relief*4.));

    float d=length(sealPoint);
    if(focus<.5){
      float path=trailDistance(p);
      float garden=meadowCover(p,path,relief,dust);
      float grass=smoothstep(.22,.74,dust*.56+vein*.19+relief*.25);
      vec3 moss=mix(vec3(.009,.021,.022),vec3(.032,.114,.069),grass);
      col=mix(col,moss,garden*(.87+.11*edge));
      float road=(1.-garden)*(1.-smoothstep(.75,1.5,path));
      col+=vec3(.019,.024,.037)*road*(.6+edge*.4);
      float inlay=ring(path,.68,.019,pixels)*(1.-garden)*smoothstep(.4,.8,seed);
      col+=vec3(.16,.096,.033)*inlay*smoothstep(1.84,2.05,d);
      col*=mix(vec3(.87,.97,1.04),vec3(1.32,.68,.91),dusk);
    }
    if(d<2.1){
      float seal=inlay(sealPoint,d,pixels);
      float wear=mix(.15+.65*smoothstep(.16,.68,relief*vein),.95,focus);
      col+=seal*wear*vec3(.31,.18,.068);
    }
    col+=light*vec3(.049,.036,.034)/(.68+dist*dist);
    vec2 offset=vec2(.22,-.32);
    col*=.42+.58*smoothstep(.06,.68,length((center-sealPoint-offset)*vec2(1.05,.86)));
    col*=.47+.53*smoothstep(.08,.74,dist);

    col*=1.-ash*(.78-.41*dust);
    col=mix(col,vec3(.018,.036,.056),smoothstep(18.,44.,dist));
    gl_FragColor=vec4(col,1.);
  }`

export function createPaving(parent,hall){
  const center=new T.Vector2(),light=new T.Color()
  const {cuts,crater,reset,advance}=createImpactTerrain(parent)
  const focus={value:0},detail={value:2},dusk={value:0}
  const mat=fxMaterial({
    uniforms:{center:{value:center},medallions:{value:new T.Vector2()},light:{value:light},...cuts,focus,detail,dusk},
    fragmentChunks:['hash21_a','noise2d','fbm3'],vertex,fragment
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),mat)
  mesh.name='Weathered slate'
  // After everything that stands on it, so hidden floor is never shaded.
  mesh.renderOrder=.5
  parent.add(mesh)
  const dais=new T.Mesh(mesh.geometry,mat.clone())
  dais.material.uniforms.focus.value=1
  dais.position.y=STUDIO_FLOOR_Y
  dais.name='Hall of vows · inlay'
  hall.add(dais)
  function update(run,dt,lod,portrait,travel=0){
    const {x,z,cast}=run
    light.set(cast?.accent||run.hero.accent)
    center.set(x,z)
    const seals=dais.material.uniforms.medallions.value
    seals.set(-travel,-travel-(run.trip?.span??0)*Math.SQRT1_2)
    dais.material.uniforms.light.value.copy(light)
    dais.material.uniforms.detail.value=lod
    focus.value=Number(portrait)
    detail.value=lod
    dusk.value=portrait?0:T.MathUtils.smoothstep(run.elapsed||0,180,315)
    mesh.position.set(x,STUDIO_FLOOR_Y,z)
    advance(run,dt,lod)
  }
  return {update,reset,crater,field:{...cuts,light:mat.uniforms.light,dusk,center:mat.uniforms.center}}
}
