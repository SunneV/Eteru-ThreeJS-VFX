import {instancedFromOwned} from '../../core/geometry/instanced.js'
import * as T from 'three'

// Bend a vane around its quill, then articulate both wings about the
// shoulder. Primary and covert feathers have separate roots and lengths.
// The shape and all surface motion are evaluated on the GPU.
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
  const span=boots?.61:1
  const y=boots?.84:2.13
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
    float pulse=sin(tm*2.28-.83*s);
    float rise=s+.08*quill.w;
    float beat=pulse*(.24+.19*s);
    vec3 shaft=vec3(.11+1.92*s,1.47*s+.61*sin(s*3.14),.22*row);
    vec3 tip=vec3(1.+2.07*s+.74*sin(s*2.24),-1.46+3.41*pow(s,1.59)+.22*quill.w,.15*row-.42*s);
    vec3 slope=(tip-shaft)*spread;
    float arch=(.17+.16*s)*spread;
    vec3 loc=shaft+slope*v;
    loc.y+=arch*sin(3.14159*v)+.21*row;
    float along=.24+.91*s+.16*v;
    loc.y+=beat*along;
    float width=(.164+.126*s)*pow(max(0.,sin(v*3.14159)),.64)*spread;
    vec2 side=normalize(vec2(-slope.y-3.14159*arch*cos(v*3.14159),slope.x));
    loc.xy+=side*skew*width;
    loc.z+=width*(.69-.59*abs(skew))+.031*sin(v*9.+tm*4.+quill.w);
    loc.z+=.47*sin(2.28*tm-1.57*s-.67*v)*along;
    loc.x*=quill.x;
    loc*=wingSpan;
    loc.y+=axisY;
    loc.xz+=.061*wind*v*v*wingSpan;
    vp=vec3(s,row,quill.w);
    mv=modelViewMatrix*vec4(loc,1.);
  `,attrs:'attribute vec4 quill; uniform float wingSpan,axisY;',extra:{
    wingSpan:{value:span},axisY:{value:y},temper:{value:state}
  }})
  crown.frustumCulled=false
  filaments({
    parent:root,count:detail?16:8,knots:56,age:.89,speed:.58,spray:440,
    path:`
      vec4 evaluatePath(float t,float v,out float light) {
        float s=strand.y;
        float h=bell(v);
        float beat=sin(t*2.28-.83*v)*(.12+.36*v);
        float span=.02+v*(2.61+.84*s);
        float y=1.57*h+v*(2.17*s-.11)+beat+.12*strand.z;
        float z=.51*sin(t*2.28-1.57*v)+.23*s+.41;
        vec3 p=vec3(strand.x*span,y,z)*wingSpan;
        p.y+=axisY;
        p.xz+=.051*wind*v*v;
        light=.25+.36*strand.w;
        return vec4(p,wingSpan*(.034+.044*s)*h);
      }
    `,specs:{wingSpan:span,axisY:y},
    data:i=>[i%2===0?1:-1,hash(Math.floor(i/2)+61),hash(i+8),hash(i+51)],order:5
  })
}
