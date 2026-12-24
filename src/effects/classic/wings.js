import {instancedFromOwned} from '../../core/geometry/instanced.js'
import * as T from 'three'
import {bodyAt,wingCarry,wingFlight} from '../../shared/wings/index.js'

// The wings hang on a body, see src/shared/wings: they come after it, bend from
// the shoulder to the tips, swing past their place and settle. A wing of this
// reach is slow, boots carry small quick ones. The heaviest stroke lands in the
// middle of the loop, where the camera comes in.
const reach=4
function flightOf(recipe,boots){
  const {seed=1,loop=true,duration=5}=recipe
  const flight=wingFlight({seed,seconds:duration,loop:!!loop,opens:.02*duration,hits:[(loop?.5:.4)*duration],leaves:loop?null:.74*duration,
    size:boots?2.6:6.4,lead:.78,trail:-1,fold:-1.25,swing:boots?.56:.6,loose:.5,high:1.17})
  // The height at which the body floats on average: there it was drawn.
  let floats=0
  if(loop)for(let i=0;i<32;i++)floats+=bodyAt(flight,i*duration/32)[0]/32
  return {...flight,rise:t=>(bodyAt(flight,t)[0]-floats)*reach,floats}
}

// Bend a vane around its quill, then carry it with the arm it grows on.
// Primary and covert feathers have separate roots and lengths. The shape and
// all surface motion are evaluated on the GPU. Gives the flight, so that what
// belongs to the body can go with it.
export function spanFeathers({recipe,draw,root,detail,hash,filaments}){
  const n=9+Math.round(Math.min(9,recipe.density*5))
  const rows=detail?3:2
  const quills=instancedFromOwned(new T.PlaneGeometry(1,1,detail?24:12,detail?6:3))
  quills.instanceCount=n*2*rows
  const seed=new Float32Array(quills.instanceCount*4)
  for(let i=0;i<quills.instanceCount;i++){
    const layer=Math.floor(i/(n*2))
    seed.set([Math.floor(i/n)%2===0?1:-1,(i%n)/(n-1),layer,hash(i%n+72*layer)],4*i)
  }
  quills.setAttribute('quill',new T.InstancedBufferAttribute(seed,4))
  const boots=recipe.wingStyle==='boots'
  const span=boots?.61:1,flight=flightOf(recipe,boots),carry=wingCarry('wing',detail)
  const y=(boots?.84:2.13)-flight.floats*reach*span
  const state=recipe.wingStyle==='electric'?1:(recipe.wingStyle==='fire'||recipe.wingStyle==='phoenix')?2:0
  const crown=draw(quills,`
    float v=uv0.x;
    float w=abs(p.y);
    float side=p.y<0.?-1.:1.;
    float flow=v-.14*w+.03*vp.x;
    float fine=mist(vec2(flow*18.,w*.81+variation));
    float layer=mist(vec2(flow*8.-tm*1.72,p.y*1.46+tm*.22));
    float trunk=exp(-19.*w)*smoothstep(.0,.13,v);
    float veins=sin(173.*flow+fine*4.6);
    float barb=pow(.5+.5*veins,7.);
    float edge=.76+.12*layer+.059*(fine-.5)-.071*barb;
    float erosion=temper>.5?.14:.05;
    edge+=erosion*(layer-.51)*v*2.;
    float limit=max(.05,.5*fwidth(p.y));
    float feather=1.-smoothstep(edge-.09-limit,edge+limit,w);
    float fringe=exp(-18.*abs(w-edge));
    float sheen=pow(.5+.5*cos(flow*6.9-tm*3.2+vp.x*2.7),5.);
    float glow=trunk*.59+barb*.18+sheen*.18+fringe*.51;
    // Heat that a stroke drives from the shoulder out to the tips.
    glow+=vn.x*(.16*trunk+.13*barb+.12*fringe);
    if(temper>1.5){
      glow+=.52*exp(-abs(layer-.57)*21.)*v;
    }else if(temper>.5){
      float spark=ink(p.y+.41*(fine-.5),.026);
      glow+=spark*.46;
    }
    float light=sat(.13+.48*v+.21*layer+.08*side+.14*vp.y);
    col=mix(c0*.31,c1,.21+.67*light)*(.34+.41*light);
    col=mix(col,c2,.48*smoothstep(.43,1.08,light));
    col+=c2*glow*(.68+.72*v);
    a=feather*(.53+.31*layer+.16*sheen)+.31*glow;
    a*=smoothstep(.0,.057,v)*(1.-smoothstep(.87,1.,w));
  `,{parent:root,order:4,vertex:`
    float s=quill.y;
    float row=quill.z;
    float v=uv.x;
    float skew=uv.y*2.-1.;
    float spread=1.-row*.27;
    vec3 shaft=vec3(.11+1.92*s,1.47*s+.61*sin(s*3.14),.22*row);
    vec3 tip=vec3(1.+2.07*s+.74*sin(s*2.24),-1.46+3.41*pow(s,1.59)+.22*quill.w,.15*row-.42*s);
    vec3 slope=(tip-shaft)*spread;
    float arch=(.17+.16*s)*spread;
    vec3 loc=shaft+slope*v;
    loc.y+=arch*sin(3.14159*v)+.21*row;
    // Its place in the wing: how far out, and from the front edge back.
    vec2 seat=loc.xy-vec2(.11,0.);
    float far=min(1.,length(seat)/${reach}.),low=clamp((wingTake.z-atan(seat.y,seat.x+.0001))/wingTake.w,0.,1.);
    // The quill goes with the arm. Its end comes later, every one in its own time.
    float late=tm-v*(.012+.03*quill.w)-.012*row,air=wingLoad(quill.x,far,late);
    float width=(.164+.126*s)*pow(max(0.,sin(v*3.14159)),.64)*spread;
    vec2 side=normalize(vec2(-slope.y-3.14159*arch*cos(v*3.14159),slope.x));
    loc.xy+=side*skew*width;
    loc.z+=width*(.69-.59*abs(skew))+.031*sin(v*9.+tm*4.+quill.w);
    // The air bows it and shakes its end in a hard stroke.
    loc.z+=.3*air*v*v*(.4+s);
    loc.xy+=side*.035*air*v*v*sin(tm*21.+quill.w*41.);
    loc.x*=quill.x;
    loc=wingCarry(loc,vec3(.11*quill.x,0.,0.),quill.x,${reach}.,far,low,late);
    vn=vec3(wingFlush(far,late),0.,0.);
    loc*=wingSpan;
    loc.y+=axisY;
    loc.xz+=.061*wind*v*v*wingSpan;
    vp=vec3(s,row,quill.w);
    mv=modelViewMatrix*vec4(loc,1.);
  `,attrs:'attribute vec4 quill; uniform float wingSpan,axisY;'+carry,extra:{
    wingSpan:{value:span},axisY:{value:y},temper:{value:state}
  }})
  Object.assign(crown.material.uniforms,flight.uniforms)
  crown.frustumCulled=false
  filaments({
    parent:root,count:detail?16:8,knots:56,age:.89,speed:.58,spray:440,
    maps:flight.uniforms,path:`${carry}
      vec4 evaluatePath(float t,float v,out float light) {
        float s=strand.y;
        float h=bell(v);
        float span=.02+v*(2.61+.84*s);
        float y=1.57*h+v*(2.17*s-.11)+.12*strand.z;
        vec3 p=vec3(strand.x*span,y,.23*s+.41);
        p=wingCarry(p,vec3(.11*strand.x,0.,0.),strand.x,${reach}.,t-.03*v*strand.w)*wingSpan;
        p.y+=axisY;
        p.xz+=.051*wind*v*v;
        light=.25+.36*strand.w;
        return vec4(p,wingSpan*(.034+.044*s)*h);
      }
    `,specs:{wingSpan:span,axisY:y},
    data:i=>[i%2===0?1:-1,hash(Math.floor(i/2)+61),hash(i+8),hash(i+51)],order:5
  })
  return flight
}
