import * as T from 'three'
import {lcg} from '../../core/rng.js'

// What drifts through the air of the valley: petals and pollen in the wind,
// embers while it burns, ash that falls for the rest of the scene.
export function createAir(group,land,{seed,eco,wind}){
  const random=lcg(seed+5),count=eco?500:1500,geo=new T.InstancedBufferGeometry(),box=22
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(12),3))
  geo.setIndex([0,1,2,0,2,3])
  geo.setAttribute('seat',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},()=>random()),4))
  geo.instanceCount=count
  const mood={value:new T.Vector3(1,0,0)},breeze={value:new T.Vector2(...wind)}
  // mood: petals, embers, ash.
  const material=land.teach(new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false}),{key:'air',own:{mood,breeze},
    vertexHead:`attribute vec4 seat;uniform vec3 mood;uniform vec2 breeze;varying vec4 vMote;varying vec2 vCard;varying vec3 vPlace;
vec3 driftOf(vec4 s,vec3 speed){
  vec3 b=vec3(${box.toFixed(1)},9.,${box.toFixed(1)}),mid=cameraPosition-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])*7.;
  vec3 p=s.xyz*b+speed*now;
  return p+floor((mid-p)/b+.5)*b;
}
`,
    normal:`float kind=seat.w<mood.x?0.:seat.w<mood.x+mood.y?1.:seat.w<mood.x+mood.y+mood.z?2.:3.,dice=fract(seat.w*77.),more=fract(seat.w*193.);
      vec3 speed=kind<.5?vec3(breeze.x*1.5,-.10,breeze.y*1.5):kind<1.5?vec3(breeze.x*.5,.85+dice,breeze.y*.5):vec3(breeze.x*.22,-.42-.3*dice,breeze.y*.22);
      vec3 mid=driftOf(seat,speed);
      mid+=vec3(sin(now*1.3+dice*30.),.6*sin(now*1.9+more*40.),cos(now*1.1+dice*50.))*(kind<1.5?.32:.16);
      vec2 wash=blow(mid.xz);mid.xz+=wash*.5;
      float petal=step(.55,dice)*step(kind,.5),size=kind<.5?mix(.006,.026,petal):kind<1.5?.007+.011*more:.009+.020*more*more,turn=now*(1.5+3.*dice)+more*40.;
      vec3 e=normalize(mid-cameraPosition),right=normalize(cross(e,vec3(0.,1.,0.))),up=cross(right,e);
      float soil=mid.y-hills(mid.xz);
      size*=step(kind,2.5)*smoothstep(.02,.25,soil)*smoothstep(1.6,4.2,distance(mid,cameraPosition))*smoothstep(11.,8.5,distance(mid,cameraPosition));
      vec2 card=position.xy*vec2(1.,petal>.5?.35+.65*abs(sin(turn)):1.);
      card=mat2(cos(turn*.6),sin(turn*.6),-sin(turn*.6),cos(turn*.6))*card;
      vec3 bladeAt=mid+(right*card.x+up*card.y)*size;
      vec3 objectNormal=vec3(0.,1.,0.);
      vMote=vec4(kind,dice,more,petal);vCard=position.xy;`,
    begin:'vec3 transformed=bladeAt;vPlace=bladeAt;',fragmentHead:'varying vec4 vMote;varying vec2 vCard;varying vec3 vPlace;\n',
    color:`{
      float r=length(vCard*vec2(1.,1.+.35*vMote.w*vCard.x));if(r>1.)discard;
      vec3 c=vMote.w>.5?mix(vMote.z<.30?vec3(.56,.38,.86):vec3(.98,.60,.52),vec3(1.,.90,.80),step(.74,vMote.y))*(.55+.45*vMote.y):vec3(1.,.86,.52);
      if(vMote.x>.5)c=vec3(.05,.03,.02);
      if(vMote.x>1.5)c=vec3(.52,.50,.52)*(.6+.6*vMote.y);
      diffuseColor=vec4(c,vMote.w>.5?.92:vMote.x>1.5?.55*smoothstep(1.,.3,r):smoothstep(1.,.0,r));
    }`,
    emissive:`if(vMote.x<.5)totalEmissiveRadiance+=diffuseColor.rgb*(vMote.w>.5?.30:1.1);
      else if(vMote.x<1.5)totalEmissiveRadiance+=vec3(1.,.36,.07)*(2.2+2.6*sin(now*9.+vMote.y*60.));`})
  const mesh=new T.Mesh(geo,material)
  mesh.name='meadow_air'
  mesh.frustumCulled=false
  mesh.renderOrder=3
  group.add(mesh)
  return {mood}
}
