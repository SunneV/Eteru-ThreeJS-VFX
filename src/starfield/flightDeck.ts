import {trackedContact} from './approach.js'
import * as T from 'three'
import {planeLevel,ringRadius,sectorRings} from './sectorRings.js'
import {fxMaterial} from '../core/material.js'

// The tactical grid is fixed in world coordinates. It slides under the
// hull during a turn and fades at glancing angles to avoid a hard horizon.
const vertex=`
  varying vec2 world;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    world=p.xz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`
const fragment=`
  varying vec2 world;
  uniform vec2 center;
  uniform float extent,strength,clock;
  uniform vec2 reach;
  uniform vec3 arcs[3];
  uniform int posts;
  uniform vec3 tint;
  float lines(vec2 p){
    vec2 d=max(fwidth(p),vec2(.0001));
    vec2 g=abs(fract(p+.5)-.5)/d;
    return (1.-smoothstep(.07,.88,min(g.x,g.y)))*(1.-smoothstep(.15,.55,max(d.x,d.y)));
  }
  void main(){
    float fade=1.-smoothstep(.2,1.,distance(world,center)/extent);
    float mainLine=lines(world/10.);
    float fine=lines(world/2.);
    vec2 dots=(fract(world/10.+.5)-.5)/max(fwidth(world/10.),vec2(.0001));
    float node=1.-smoothstep(.6,1.9,length(dots));
    float opacity=max(.082*fine,.145*mainLine)+node*.16;
    vec2 d=world-center;
    float r=length(d),blur=max(fwidth(r),.014);
    float beam=0.;
    float width=clamp(blur,.014,.19);
    float period=sin(.96*r-clock*3.);
    vec2 direction=d/max(.0001,r);
    for(int i=0;i<3;i++){
      if(i>=posts)break;
      float inside=dot(direction,arcs[i].xy)-arcs[i].z;
      float soft=max(fwidth(inside),.0004);
      float rim=1.-smoothstep(.0,soft*1.1,abs(inside));
      float limits=1.-smoothstep(.0,1.05*width,min(abs(r-reach.x),abs(r-reach.y)));
      float coverage=smoothstep(-soft,soft,inside);
      float zone=smoothstep(reach.x-blur,reach.x+blur,r)*(1.-smoothstep(reach.y,reach.y+blur,r));
      float pulse=pow(max(0.,period),13.);
      beam=max(beam,zone*(coverage*(.026+.021*pulse)+rim*(.36+.19*pulse))+coverage*limits*.69);
    }
    beam*=1.-smoothstep(.18,1.,blur);
    vec3 dye=mix(vec3(.48,.82,.96),tint,step(.008,beam));
    gl_FragColor=vec4(dye,max(opacity*fade,beam)*strength);
  }`

export function createFlightDeck(scene){
  const rings=sectorRings(scene)
  const center={value:new T.Vector2()},extent={value:65},strength={value:1}
  const arcs={value:Array.from({length:3},()=>new T.Vector3())},reach={value:new T.Vector2()}
  const posts={value:0},tint={value:new T.Color()},clock={value:0}
  const material=fxMaterial({vertex,fragment,uniforms:{center,extent,strength,arcs,reach,posts,tint,clock},transparent:true,
    depthWrite:false,colorspace:false})
  const grid=new T.Mesh(new T.PlaneGeometry(430,430).rotateX(-Math.PI*.5),material)
  grid.name='Ecliptic reference'
  grid.renderOrder=-480
  grid.visible=false
  scene.add(grid)
  return function display(battle,lens,intro,state,width,height,hover){
    grid.visible=!!battle&&!battle.done&&!lens.cinema&&intro<.5
    rings(battle,grid.visible?1-2*intro:0,width,height,hover)
    if(!grid.visible)return
    const ship=battle.units[0]
    const gun=ship.spec.loadout[state.slot]
    posts.value=gun?.mounts.length??0
    if(gun){
      const target=trackedContact(battle)
      const angle=target?Math.atan2(target.z-ship.z,target.x-ship.x):0
      const gap=target?Math.hypot(target.x-ship.x,target.z-ship.z):Infinity
      let lined=false
      for(const [i,mount] of gun.mounts.entries()){
        const a=ship.heading+mount.center
        arcs.value[i].set(Math.cos(a),Math.sin(a),Math.cos(mount.half))
        if(Math.cos(a-angle)>=arcs.value[i].z)lined=true
      }
      if(lined&&gap<=gun.range&&gap>=gun.min)tint.value.setRGB(.41,.94,.87)
      else tint.value.setRGB(1,.76,.38)
      clock.value=battle.time
      reach.value.set(Math.max(gun.min,ringRadius(ship)*1.13),gun.range)
    }
    grid.position.set(ship.x,planeLevel(ship),ship.z)
    center.value.set(ship.x,ship.z)
    strength.value=(lens.overview?1.16:.91)*Math.max(0,1-intro*2)
    extent.value=lens.overview?200:Math.min(200,Math.max(84,ship.radius*19,110/Math.sqrt(lens.zoom)))
  }
}
