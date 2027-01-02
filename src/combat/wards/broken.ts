import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../../engine/soundstage.js'
import {flightGLSL,frontGLSL,hallGLSL,heatGLSL,hits} from './glsl.js'

interface BreakPhase {
  ports?:T.IUniform<T.Vector3[]>
  fraction?:T.IUniform<number>
  hand?:T.IUniform<T.Vector3>
  tap?:T.IUniform<T.Vector3>
}


// One material for everything that can break: standing, cracked, flying and
// lying on the ground. A barrier supplies how its pieces give way (settle),
// how they are thrown (launch) and what they are made of (matter).
export function breakUniforms(palette,seed=0){
  const result={
    strikes:{value:Array.from({length:hits},()=>new T.Vector4(0,0,0,-1))},
    blows:{value:Array.from({length:hits},()=>new T.Vector4(1,0,0,0))},span:{value:1},blunt:{value:0},clock:{value:0},
    // The blow that the cracks were cut for, and what an arrow took with it.
    slit:{value:new T.Vector4(1,0,0,0)},pierced:{value:-1},wait:{value:0},
    // How far the cracks have come, how much of the strength is gone.
    crack:{value:0},damage:{value:0},rise:{value:0},
    // Seconds since the breach and since the first pieces were knocked out.
    after:{value:-1},knocked:{value:-1},hole:{value:new T.Vector3()},
    life:{value:1.8},strain:{value:0},seed:{value:seed},ground:{value:floorY},
    deep:{value:new T.Color(palette[0])},body:{value:new T.Color(palette[1])},pale:{value:new T.Color(palette[2])}
  }
  return result as typeof result & BreakPhase
}

const vertex=({upright,settle,launch,extra=''})=>/* glsl */`
  attribute vec3 hub;
  attribute vec4 dice,edge;
  attribute vec2 kind;
  uniform float clock,crack,damage,rise,after,knocked,pierced,wait,life,strain,seed,ground;
  uniform vec3 hole;
  uniform vec4 slit;
  varying vec3 face,spot,rest,bevel,toHit;
  varying vec4 roll;
  varying vec2 sort;
  varying float gap,loose,glow,flying,gone;
  ${frontGLSL}
  ${flightGLSL}
  ${extra}
  void main(){
    vec3 n=${upright};
    vec3 wave=waves(hub);
    float d=off(hub,hole,slit);
    roll=dice;sort=kind;gap=edge.w;rest=position;
    glow=wave.x;
    loose=smoothstep(0.,.16,crack*(.82+.36*dice.x)-d);
    vec3 arm=position-hub,home=hub,push=vec3(0.);
    float delay=0.,spin=5.+15.*dice.y*dice.y,start=after,shrink=1.;
    vec3 axis=normalize(dice.yzx-.5+vec3(.001,.002,.003));
    ${settle}
    vec4 base=modelMatrix*vec4(home,1.);
    mat3 frame=mat3(modelMatrix);
    vec3 up3=normalize(frame*n),centre=base.xyz,offset=frame*arm,look=frame*normal,side=frame*edge.xyz;
    flying=0.;gone=0.;
    ${launch}
    float t=start-delay;
    if(kind.x>2.5&&t<=0.)shrink=0.;
    if(start>=0.&&t>0.){
      float air,land,still;
      centre=flown(base.xyz,frame*push,t,ground+.012+.02*dice.z,air,land,still);
      vec3 turnAxis=normalize(frame*axis);
      offset=turned(offset,up3,turnAxis,spin,air,land);
      look=turned(look,up3,turnAxis,spin,air,land);
      side=turned(side,up3,turnAxis,spin,air,land);
      flying=min(1.,t*14.);
      gone=smoothstep(.45,1.,t/life+.22*dice.w-.1);
    }
    vec3 world=centre+offset*shrink*(1.-gone*gone*.3);
    face=look;bevel=side;spot=world;
    toHit=(modelMatrix*vec4(hole+n*.34*span,1.)).xyz-world;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`

const head=/* glsl */`
  uniform vec3 deep,body,pale,hole;
  uniform vec4 slit;
  uniform float clock,crack,damage,rise,after,strain,seed;
  varying vec3 face,spot,rest,bevel,toHit;
  varying vec4 roll;
  varying vec2 sort;
  varying float gap,loose,glow,flying,gone;
  // The blow is a lamp too: relief in front of it shows its slopes.
  float lampAt(vec3 m){return max(0.,dot(m,normalize(toHit)))/(1.+3.2*dot(toHit,toHit));}
  ${frontGLSL}
  ${hallGLSL}
  ${heatGLSL}
`

export function brokenMaterial(uniforms,{upright='vec3(0.,0.,1.)',settle='',extra='',launch,matter,depthWrite=false,chunks=[]}){
  return fxMaterial({
    uniforms,transparent:true,depthWrite,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    chunks:['hash21_a'],fragmentChunks:['noise2d','fbm3',...chunks],
    vertex:vertex({upright,settle,launch,extra}),
    // matter writes: light (premultiplied) and cover (how much it hides).
    fragment:head+`
      void main(){
        vec3 toEye=normalize(cameraPosition-spot),n=normalize(face);
        if(dot(n,toEye)<0.)n=-n;
        vec3 light=vec3(0.);
        float cover=0.;
        ${matter}
        // Going out: holes eat a piece from its thin places, the rim glows.
        if(gone>0.){
          float grain=noise(rest.xy*9.+rest.z*7.+roll.x*40.)*.62+noise(rest.xy*31.+roll.y*30.)*.38;
          float left=grain-gone*1.12;
          if(left<0.)discard;
          light=light*(1.-.6*gone)+mix(body,pale,.5)*(1.-smoothstep(0.,.13,left))*1.6*(1.-gone);
        }
        cover=clamp(cover*rise,0.,1.);
        light*=rise;
        if(cover<.004&&max(light.r,max(light.g,light.b))<.004)discard;
        gl_FragColor=vec4(light,cover);
      }`
  })
}

// The pane and its splinters are one geometry and one material. Two names
// keep them apart for whoever needs to know which of them is showing.
export function brokenPair(root,geometry,material,order=4){
  const make=name=>{
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.renderOrder=order
    mesh.visible=false
    root.add(mesh)
    return mesh
  }
  return {panel:make('Barrier pane'),shards:make('Barrier shards')}
}
