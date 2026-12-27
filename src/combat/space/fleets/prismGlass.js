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
  float swing=slack.w*(.29*hover+.73*open)+slack.z*time*.23;
  vec3 axis=normalize(vec3(1.,.31*sin(serial*11.),.31*cos(serial*7.)));
  vec3 arm=position-seat;
  vec3 mid=seat+motion.xyz*(open+.055*hover);
  float turn=slack.z*time*.097,d=cos(turn),e=sin(turn);
  mid.yz=mat2(d,e,-e,d)*mid.yz;
  // A connected lattice or scale turns rigidly around a common axis.
  // Axles with a stop fold only part way. Free dials sweep a full circle.
  bool linked=abs(slack.x)>.001;
  if(linked){
    axis=motion.xyz;
    swing=slack.x*time;
    if(slack.w>0.)swing=slack.w*(sin(swing)+.68*sign(slack.x)*open);
    mid=vec3(0.);
    arm=position;
  }
  float c=cos(swing),s=sin(swing);
  arm=arm*c+cross(axis,arm)*s+axis*(dot(axis,arm)*(1.-c));
  vec3 transformed=mid+arm;
  vec3 lookFrom=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  facetPos=position;stone=vec4(linked?position-seat:arm,slack.y);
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
  float wide=stone.w,cell=min(wide*1.5,.95);
  vec3 ray=refract(normalize(gaze),normalize(facetNormal),.62);
  vec3 near1=inner((stone.xyz+ray*wide*.75)/cell);
  vec3 near2=inner((stone.xyz+ray*wide*1.9)/(cell*1.7)+3.7);
  float fine=1.-smoothstep(.2,.8,fwidth(stone.x+stone.y+stone.z)/cell);
  float crease=max(near1.y,.6*near2.y)*fine;
  // A sealed nebula under black glass. Refraction moves its dust lanes
  // independently of the precise markings cut into the polished face.
  float cloud=patina((stone.xy+stone.z*vec2(.31,.63)+ray.xy*wide)*2.3/heart);
  float oxide=smoothstep(.016,.09,vColor.r-vColor.b);
  vec3 nebula=mix(vec3(.005,.017,.041),vec3(.042,.25,.27),cloud*cloud);
  nebula=mix(nebula,vec3(.22,.094,.019),oxide);
  float rayLight=near1.x*near1.x*near2.x;
  vec3 body=nebula*(.13+.83*rayLight+.52*crease+.18*cloud);
  // Fine crystal inclusions drift behind the fixed surface etching.
  float cloudRim=exp(-19.*abs(cloud-.68));
  body+=vec3(.019,.12,.136)*cloudRim*(.15+.73*near2.x)*(1.-oxide)*fine;
  float proximity=1./(1.+dot(facetPos,facetPos)/(heart*heart));
  float through=max(0.,dot(ray,normalize(-facetPos)));
  vec3 core=vec3(.87,.435,.123)*proximity*proximity;
  body+=core*(.14+2.6*through*through*through)*(.43+near1.x)*(.75+.89*open);
  // Recessed gold fillets, interrupted at the engraved joints. The
  // longitudinal and cross cuts have separate anti-aliasing footprints.
  vec2 panel=plane.x>max(plane.y,plane.z)?stone.zy:plane.z>plane.y?stone.xy:stone.xz;
  vec2 coords=panel/heart*vec2(1.43,2.1);
  coords.x+=.38*coords.y;
  vec2 line=abs(fract(coords+.5)-.5),grad=max(fwidth(coords),vec2(.0001));
  vec2 groove=(1.-smoothstep(vec2(.005),vec2(.022)+grad*.74,line))*.06/(.06+grad);
  float joint=max(groove.x,groove.y);
  float glyph=step(.51,chipGrain(floor(coords*vec2(11.,1.)+.5)+floor(glow.xy*5.)));
  float inlay=groove.y*(.17+.76*glyph)+groove.x*(.12+.25*step(.33,line.y));
  float pulse=.5+.5*cos(time*1.74-length(facetPos)*3.1/heart);
  float light=dot(normal,mat3(viewMatrix)*sunVector);
  vec3 back=reflect(-eye,normal),star=mat3(viewMatrix)*sunVector;
  float glare=max(0.,dot(back,star));
  float band=exp(-6.*(back.y-.4)*(back.y-.4));
  float schlick=.04+.96*edge*edge*edge*edge*edge;
  outgoingLight=(outgoingLight*.49+body*(.87-.46*schlick))*(1.-joint*.78);
  outgoingLight+=vec3(.91,.462,.137)*inlay*(.31+.52*max(light,0.)+.25*pulse);
  float seal=exp(-65.*abs(line.x-.07)-16.*abs(line.y-.12));
  seal+=exp(-36.*abs(line.x-.32)-28.*abs(line.y-.073))*glyph;
  outgoingLight+=vec3(.19,.71,.76)*seal*(.59+.69*pulse)*fine;
  outgoingLight+=vec3(.12,.21,.25)*band*(.038+.91*schlick);
  outgoingLight+=vec3(.96,.85,.67)*(.94*exp(154.*(glare-1.))+.096*exp(12.*(glare-1.)));
  outgoingLight+=mix(vec3(.21,.41,.42),vec3(.43,.29,.12),oxide)*schlick*.65;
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

export function prismGlass(fixed=Infinity,joints=[]){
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
  return {material,dress:(mesh,ends)=>{heart.value=loosen(mesh.geometry,ends,fixed,joints)},tick:t=>{time.value=t},
    prepare(world,plan,unit,packets){
      const wear=wounds(world,plan,unit,packets),charge=windup(plan,unit)
      return t=>{
        wear(t)
        open.value=charge(t)
      }
    }}
}

// Seat is the middle of a shard. Motion holds its opening vector or a
// shared axle. Slack packs the axle speed, girth, orbit flag and travel.
function loosen(geometry,ends,fixed,joints){
  const p=geometry.attributes.position,box=new T.Box3(),q=new T.Vector3(),mid=new T.Vector3(),out=new T.Vector3()
  const data=(name,size)=>{
    const attr=new T.BufferAttribute(new Float32Array(size*p.count),size)
    geometry.setAttribute(name,attr)
    return attr
  }
  const dye=new T.Color()
  const hub=data('seat',3),motion=data('motion',4),slack=data('slack',4)
  box.setFromBufferAttribute(p)
  const whole=box.getSize(q).length()
  let begin=0
  ends.forEach((end,n)=>{
    box.makeEmpty()
    for(let i=begin;i<end;i++)box.expandByPoint(q.fromBufferAttribute(p,i))
    box.getCenter(mid)
    const size=box.getSize(q).length(),small=n>=fixed,joint=joints[n]
    out.set(mid.x*.3,mid.y,mid.z)
    const reach=Math.min(1,out.length()/(whole*.05))
    out.normalize().multiplyScalar(whole*(small?.034:.026)*reach)
    if(joint)out.fromArray(joint.axis).normalize()
    const part=(n*.6180339)%1,wide=girth(p,begin,end,size)
    // The wreck retains each blade's original mineral tint.
    dye.fromBufferAttribute(geometry.attributes.color,begin).multiplyScalar(.55+part*.73)
    for(let i=begin;i<end;i++){
      geometry.attributes.color.setXYZ(i,dye.r,dye.g,dye.b)
      hub.setXYZ(i,mid.x,mid.y,mid.z)
      motion.setXYZW(i,out.x,out.y,out.z,part)
      slack.setXYZW(i,joint?.speed??0,wide,small?1:0,joint?.stop??(small?.6:.045*reach))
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
  float angle=time*.62;
  mat2 rotor=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec3 n=normal;
  n.yz=rotor*n.yz;
  spot.yz=rotor*spot.yz;
  vec4 view=modelViewMatrix*vec4(spot*(1.-jet)*(1.+.035*sin(time*2.7+spot.x*4.)),1.);
  face=normalize(normalMatrix*n)*sign(-view.z);
  gl_Position=projectionMatrix*view;
}`
// The core burns white in its middle and saturated on its edges. It never
// turns into a round blob, because the facets of the fire stay visible.
const fragment=`
varying vec3 tint,face,spot;
uniform float time,gain;
void main(){
  float front=abs(normalize(face).z);
  float lick=.5+.5*sin(spot.x*9.+spot.y*13.-time*2.7)*sin(spot.z*11.-spot.x*4.+time*3.);
  float hot=front*front*front*(.4+.7*lick);
  float stream=.5+.5*cos(time*3.6-spot.x*7.+spot.z*5.);
  vec3 color=tint*(.68+1.64*hot+.46*stream)+vec3(1.,.83,.5)*hot*hot*(1.55+.79*gain);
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
