import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {temper} from '../temper.js'
import {windup} from './poise.js'

// Cut stone around a burning core. Every shard has its own middle, a way to
// open and a spin. Depth comes from a second set of facets, looked up along
// the bent view ray, so it slides under the surface when the ship turns.
const pose=`
  float serial=motion.w;
  float hover=sin(time*(.71+.23*fract(serial*3.7))+serial*6.2831853);
  float swing=slack.w*(.5*hover+.9*open)+slack.z*time*.42;
  vec3 axis=normalize(vec3(1.,.31*sin(serial*11.),.31*cos(serial*7.)));
  vec3 arm=position-seat;
  float c=cos(swing),s=sin(swing);
  arm=arm*c+cross(axis,arm)*s+axis*(dot(axis,arm)*(1.-c));
  // The small splinters also travel around the long axis of the ship.
  vec3 mid=seat+motion.xyz*(open+.055*hover);
  float turn=slack.z*time*.17,d=cos(turn),e=sin(turn);
  mid.yz=mat2(d,e,-e,d)*mid.yz;
  vec3 transformed=mid+arm;
  vec3 lookFrom=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  facetPos=position;stone=vec4(arm,slack.y);
  facetNormal=normal*c+cross(axis,normal)*s+axis*(dot(axis,normal)*(1.-c));
  gaze=transformed-lookFrom;
  glow=seat;
`
const attributes='attribute vec3 seat;\nattribute vec4 motion,slack;\nuniform float time,open;\n'
const shared='varying vec3 facetPos,facetNormal,glow,gaze;\nvarying vec4 stone;\n'
const cut=`
  vec3 plane=abs(facetNormal);
  float level=1.,seam=0.,stamp=.5;
`
const depth=`
  vec3 eye=normalize(vViewPosition);
  float facing=clamp(dot(normal,eye),0.,1.),edge=1.-facing;
  // The bent ray in the frame of the hull, one step to the far side.
  vec3 ray=refract(normalize(gaze),normalize(facetNormal),.62);
  float wide=stone.w,cell=min(wide*1.5,.95);
  vec3 near1=inner((stone.xyz+ray*wide*.75)/cell);
  vec3 near2=inner((stone.xyz+ray*wide*1.9)/(cell*1.7)+3.7);
  float tone=near1.x*.62+near2.x*.38;
  float fine=1.-smoothstep(.2,.8,fwidth(stone.x+stone.y+stone.z)/cell);
  float crease=max(near1.y,.6*near2.y)*fine;
  // Cyan at the bow, pink at the stern. The stone itself stays dark.
  float hue=1.-smoothstep(.9,5.3,(length(facetPos)+.38*facetPos.x)/heart+1.5*(near2.x-.5)+.8*(near1.x-.5));
  // The way from ice to rose leads through violet, never through grey.
  vec3 tintA=mix(vec3(.01,.56,1.),vec3(.26,.06,1.),smoothstep(0.,.52,hue));
  tintA=mix(tintA,vec3(1.,.05,.42),smoothstep(.46,1.,hue));
  vec3 deep=tintA*tintA*.016+vec3(.002,.004,.012);
  // From afar a stone is its large facets: a few bright, most of them dark.
  float face=fract(dot(floor(facetNormal*7.+.5),vec3(.37,.61,.83)));
  face*=face*face;
  float spark=near1.x*near1.x;
  spark*=spark*near2.x;
  vec3 inside=deep+tintA*(.02+1.5*spark*facing+.05*near2.x+.34*face*(.4+.6*near2.x));
  inside+=tintA*crease*(.05+.34*near2.x*near2.x);
  // The core shines through every stone that hangs near it.
  vec3 way=-facetPos;
  float near=1./(1.+dot(way,way)/(heart*heart));
  near*=near;
  float through=max(0.,dot(ray,normalize(way)));
  inside+=mix(vec3(1.,.1,.42),vec3(1.,.42,.12),through)*near*(.25+5.*through*through*through)*(.5+near1.x)*(.75+.9*max(0.,open));
  vec3 back=reflect(-eye,normal),star=mat3(viewMatrix)*sunVector;
  float glare=max(0.,dot(back,star));
  float band=exp(-7.*(back.y-.4)*(back.y-.4));
  float schlick=.05+.95*edge*edge*edge*edge*edge;
  vec3 spectrum=.5+.5*cos(6.2831853*(vec3(0.,.33,.67)+1.7*edge+.4*tone));
  outgoingLight=outgoingLight*.035+inside*(1.-.7*schlick);
  outgoingLight+=vec3(.1,.34,.6)*band*(.03+.8*schlick);
  outgoingLight+=vec3(1.)*(2.1*exp(160.*(glare-1.))+.1*exp(14.*(glare-1.)));
  outgoingLight+=mix(tintA,spectrum,.4)*edge*edge*edge*edge*edge*.9;
`
// Seven planes of the hidden facets. Uneven on purpose, close to unit size.
const gems=[[.93,.31,.2],[-.88,.37,-.3],[.24,-.91,.34],[-.21,.52,.83],[.36,.44,-.82],[-.47,-.58,.66],[.3,-.6,-.74]]

// tone, crease and layer of the hidden facet a bent ray ends on.
const lookup=`
vec3 inner(vec3 q){
  // A skewed lattice, so the blocks never line up with an edge.
  q=vec3(dot(q,vec3(.62,.47,-.31)),dot(q,vec3(-.38,.71,.52)),dot(q,vec3(.49,-.33,.77)));
  q.x+=.31*sin(q.y*1.7+q.z*2.3);
  vec3 block=floor(q+.5);
  float salt=fract(sin(dot(block,vec3(12.7,31.1,7.4)))*437.5);
  q-=block;
  q.xy+=.24*(salt-.5);
  float first=-9.,second=-9.,id=0.;
  for(int i=0;i<7;i++){
    float k=dot(q,gems[i]);
    if(k>first){second=first;first=k;id=float(i);}
    else if(k>second)second=k;
  }
  float line=first-second;
  return vec3(fract(id*.381+salt),1.-smoothstep(.0,.025+1.4*min(.12,fwidth(line)),line),id+salt);
}
`

export function prismGlass(){
  const {bind,prepare:wounds}=temper()
  const time={value:0},open={value:0},heart={value:1}
  const material=new T.MeshStandardMaterial({vertexColors:true,fog:false,roughness:.16,metalness:.2,flatShading:true})
  material.onBeforeCompile=program=>{
    Object.assign(program.uniforms,{time,open,heart,gems:{value:gems.map(v=>new T.Vector3(...v))}})
    program.vertexShader=attributes+shared+program.vertexShader.replace('#include <begin_vertex>',pose)
    program.fragmentShader='uniform float time,open,heart;\nuniform vec3 gems[7];\n'+shared+lookup+
      program.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+cut)
        .replace('#include <opaque_fragment>',depth+'\n#include <opaque_fragment>')
    bind(program)
  }
  material.customProgramCacheKey=()=>'fleet-prism'
  return {material,dress:(mesh,ends)=>{heart.value=loosen(mesh.geometry,ends)},tick:t=>{time.value=t},
    prepare(world,plan,unit,packets){
      const wear=wounds(world,plan,unit,packets),charge=windup(plan,unit)
      return t=>{
        wear(t)
        open.value=charge(t)
      }
    }}
}

// seat: middle of the shard. motion: way it opens and its number. slack:
// size, half size, orbit and swing. Only the small splinters circle.
function loosen(geometry,ends){
  const p=geometry.attributes.position,box=new T.Box3(),q=new T.Vector3(),mid=new T.Vector3(),out=new T.Vector3()
  const data=(name,size)=>{
    const attr=new T.BufferAttribute(new Float32Array(size*p.count),size)
    geometry.setAttribute(name,attr)
    return attr
  }
  const ice=new T.Color(.05,.42,.62),violet=new T.Color(.24,.1,.7),rose=new T.Color(.68,.06,.34),dye=new T.Color()
  const hub=data('seat',3),motion=data('motion',4),slack=data('slack',4)
  box.setFromBufferAttribute(p)
  const whole=box.getSize(q).length()
  let begin=0
  ends.forEach((end,n)=>{
    box.makeEmpty()
    for(let i=begin;i<end;i++)box.expandByPoint(q.fromBufferAttribute(p,i))
    box.getCenter(mid)
    const size=box.getSize(q).length(),small=size<.062*whole
    out.set(mid.x*.3,mid.y,mid.z)
    const reach=Math.min(1,out.length()/(whole*.05))
    out.normalize().multiplyScalar(whole*(small?.034:.026)*reach)
    const part=(n*.6180339)%1,wide=girth(p,begin,end,size)
    // The glass ignores this colour. The wreck wears it when a ship shatters.
    const far=Math.min(1,mid.length()/(whole*.4))
    dye.copy(far<.5?rose:ice).lerp(violet,1-Math.abs(2*far-1)).multiplyScalar(.5+part)
    for(let i=begin;i<end;i++){
      geometry.attributes.color.setXYZ(i,dye.r,dye.g,dye.b)
      hub.setXYZ(i,mid.x,mid.y,mid.z)
      motion.setXYZW(i,out.x,out.y,out.z,part)
      slack.setXYZW(i,size,wide,small?1:0,small?.6:.045*reach)
    }
    begin=end
  })
  return whole*.085
}

// Half the thickness of a stone, from its volume and its length.
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
function girth(p,begin,end,size){
  let volume=0
  for(let i=begin;i<end;i+=3)volume+=a.fromBufferAttribute(p,i).dot(b.fromBufferAttribute(p,i+1).cross(c.fromBufferAttribute(p,i+2)))/6
  return Math.max(.01,Math.sqrt(Math.abs(volume)/size*.62))
}

const vertex=`
attribute vec3 color;
attribute vec4 nozzle;
varying vec3 tint,face,spot;
uniform float time,gain;
void main(){
  tint=color;
  spot=position;
  float jet=nozzle.w;
  // A ribbon starts from nothing: its socket folds into the core.
  vec4 view=modelViewMatrix*vec4(position*(1.-jet)*(1.+.05*sin(time*9.+position.x*4.)),1.);
  face=normalize(normalMatrix*normal)*sign(-view.z);
  gl_Position=projectionMatrix*view;
}`
// The core burns white in its middle and saturated on its edges. It never
// turns into a round blob, because the facets of the fire stay visible.
const fragment=`
varying vec3 tint,face,spot;
uniform float time,gain;
void main(){
  float front=abs(normalize(face).z);
  float lick=.5+.5*sin(spot.x*9.+spot.y*13.-time*7.)*sin(spot.z*11.-spot.x*4.+time*5.);
  float hot=front*front*front*(.4+.7*lick);
  vec3 color=tint*tint*(.55+1.9*hot)+vec3(1.,.8,.62)*hot*hot*(2.+.8*gain);
  gl_FragColor=vec4(color,1.);
}`
export function burningCore(lights,ranges,group,name){
  const time={value:0},gain={value:0}
  const mesh=lights.mount(group,name+' · running lights',fxMaterial({vertex,fragment,uniforms:{time,gain}}))
  const jet=new T.BufferAttribute(new Float32Array(mesh.geometry.attributes.position.count*4),4)
  for(const [start,end] of ranges)for(let i=start;i<end;i++)jet.setW(i,1)
  mesh.geometry.setAttribute('nozzle',jet)
  return (t,power)=>{
    time.value=t
    gain.value=power
  }
}
