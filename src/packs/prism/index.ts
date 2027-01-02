import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {prismFacets} from './facets.js'
import {prismScore} from './score.js'
import {prismCatalog} from './catalog.js'
import {frontier} from '../../shared/frontier.js'
import {crystalWings} from './wings.js'

// Enamel of a facet. Wings add the heat of their strokes.
const glass=(fine,wings=false)=>`
      uniform vec3 dusk,accent,tip;
      uniform float time,phase,mode;
      varying vec3 uvw,local;
      varying vec4 info;${wings?'varying vec2 beat;':''}
      void main(){
        vec3 d=uvw/max(fwidth(uvw),vec3(.00001));
        float distanceEdge=min(d.x,min(d.y,d.z));
        float edge=1.-smoothstep(.14,1.03,distanceEdge);${wings?`
        // A plate seen from its side is all border, it must not turn white.
        vec3 slim=fwidth(uvw);
        edge*=1.-.75*smoothstep(.1,.4,max(slim.x,max(slim.y,slim.z)));`:''}
        vec3 normal=normalize(cross(dFdx(local),dFdy(local))+vec3(1e-7));
        float light=dot(normal,normalize(vec3(-.32,.68,.69)))*.5+.5;
        float tone=.69*info.x+.31*light;
        float cell=floor(tone*5.)*.25;
        vec3 enamel=mix(dusk,accent,.086+.76*cell);
        vec3 facets=mix(enamel,tip,.84*smoothstep(.57,.85,tone));
        float lead=pow(max(0.,1.-info.z),3.);
        float flash=exp(-abs(uvw.z+.37*uvw.x+info.z*2.-1.03)*27.);
        float stripe=step(.51,info.x)*smoothstep(.53,.87,uvw.z);
        vec3 col=facets*(.63+.51*cell)+tip*(.58*flash+.43*stripe+.36*lead);
        vec3 rim=mix(dusk*.57,tip*1.32,smoothstep(.47,.67,info.x));
        col=mix(col,rim,edge*.84);
        ${fine?`
        float notch=abs(uvw.z+.25*uvw.y-.58);
        float foil=1.-smoothstep(.004,.023+fwidth(notch),notch);
        col+=tip*foil*.32*step(.49,info.x);
        `:''}
        if(mode==0.)col=mix(col,vec3(dot(col,vec3(.27,.62,.11))),.21)*.79;
        if(mode==3.)col=mix(floor(col*4.+.39)*.25,dusk*.21,step(.66,edge));
        ${wings?`// A stroke drives light to the tips, there the crystal is thinnest. It runs
        // along the edges, dark facets stay dark: they are what makes it crystal.
        col+=tip*(beat.x*.6*edge*(.2+.8*beat.y)*(.3+.7*smoothstep(.47,.67,info.x))+.5*smoothstep(.72,1.1,beat.y)*(.2+.8*edge));
        `:''}float fade=smoothstep(.0,.16,info.w)*(1.-smoothstep(86.,100.,phase));
        if(fade<.005)discard;
        gl_FragColor=vec4(col,fade*(info.y>1.5?.85:.96));
      }
    `

// The common renderer owns the animation clock. Collect matching faces at
// each scored gesture without touching its random stream or launch times.
// One depth-writing batch contains the folded plates, optics and lamp housings.
export function prism(group,r){
  const lod=r.lod??0,fine=lod<2&&r.quality!=='eco'
  const {sin,PI}=Math,tau=PI*2
  const {foil,node,track,frame,add,finish}=prismFacets(fine)
  const first=group.children.length,pairs=[]
  const update=frontier(group,r,(idx,tools)=>{
    const script=r.script||prismCatalog()[idx].script
    const api={...tools}
    // Their plates are no longer fragments of the common batch. The random
    // stream runs on as if they were, so the rest of the score keeps its shape.
    const skip=n=>{while(n--)tools.random()}
    for(const cue of script.split(' '))if(cue[0]==='F')pairs.push(crystalWings({...r,script},Number(cue.slice(1)),{fine,lod}))
    api.wings=t=>{pairs.find(pair=>pair.from===t).spread();skip(14*13)}
    api.quill=(t,tip,width)=>{
      const pair=pairs.find(pair=>t>pair.from&&t<pair.until-20)
      if(!pair)return false
      pair.quill(t,tip,width,.35);skip(13)
      return true
    }
    const collect=(name,action)=>{api[name]=(...args)=>{action(...args);return tools[name](...args)}}
    collect('rock',(t,p,v,w=.43,life=49)=>foil(t,p,add(p,v),w,life))
    collect('line',(t,p,q,w=.12,dt=13)=>{
      track(t,p,q,w,dt)
      if(dt<=8)node(t+dt,q,Math.min(.46,.19+w),20)
    })
    collect('zap',(t,p,q,m=1)=>{
      const [u,v]=frame(p,q),d=add(q,p,-1)
      const count=fine?7:4
      for(let j=0;j<count;j++){
        const f=j/count,s=j%2?1:-1
        const base=add(p,d,f),end=add(p,d,f+.94/count)
        foil(t+10*f,add(base,u,.21*s*m),add(add(end,u,-.21*s*m),v,.3*m),.104*m,21,2)
      }
      node(t+10,q,.31*m)
    })
    collect('path',(t,dt,w,fn)=>{
      const n=fine?10:5
      for(let i=0;i<n;i++){
        const f=i/n,p=fn(f),q=fn(f+.85/n)
        foil(t+dt*f,p,q,w*.69,21,2)
      }
    })
    collect('hit',(t,p=tools.G,m=1)=>{
      const count=fine?9:5
      for(let i=0;i<count;i++){
        const a=i*tau/count
        const base=tools.face(p,a,.29*m,.04)
        const end=tools.face(p,a+.18,(i%2?1.06:1.44)*m,.59*sin(a*3.))
        foil(t,base,end,.122*m,19,3)
      }
    })
    collect('spiral',(t,p,q,r1,r2,turns=1.7,dt=30,w=.11,kind=0,start=0)=>{
      const N=fine?18:8
      const at=f=>tools.ring(tools.mix(p,q,f),start+tau*turns*f,r1+(r2-r1)*f)
      for(let i=0;i<N;i+=2)foil(t+i/N*dt,at(i/N),at((i+1)/N),w*.93,24,2)
    })
    collect('wall',(t,o,R,n,angle)=>{
      for(let j=0;j<n;j++)node(t+j,tools.face(o,tau*j/n+angle,R,-.21),.34)
    })
    // Neon Zigzag's rectangular ignition track feeds a pair of angular
    // prisms. The bevels converge at the corresponding ricochet lamps.
    if(idx===24){
      const U=[-2.86,4.35,-.3],V=[2.86,4.35,-.3]
      const route=[tools.A,tools.H,tools.B,tools.L,V]
      for(let j=0;j<4;j++){
        const p=route[j],q=route[j+1]
        const [u,v]=frame(p,q),a=tools.mix(p,q,.32),b=tools.mix(p,q,.68)
        foil(11+j*6,add(p,v,.24),add(a,u,.43),.23,26)
        foil(13+j*6,add(a,u,.43),add(b,u,-.34),.16,26)
        foil(15+j*6,add(b,u,-.34),add(q,v,.24),.21,26)
      }
      node(31,U,.51,25);node(36,V,.51,25)
      node(42,tools.C,.62,21)
      // A folded light pipe follows the upward pulse. Successive sections
      // catch its light over the same nine ticks as the source beam.
      const bend=[tools.G,[-.98,.61,.59],[.83,1.08,.32],[-.65,1.58,.44],tools.C]
      for(let j=0;j<4;j++){
        const a=bend[j],b=bend[j+1]
        foil(42+2.25*j,a,b,.23,26,2)
        node(42+2.25*j,a,.18,21)
      }
      for(let j=-2;j<=2;j++){
        const end=tools.plus(tools.H,1.42*j,0)
        foil(51,tools.C,end,.18,24,2)
        node(63,end,.25,17)
      }
    }
    prismScore(script,api)
  },{prism:true})
  const geometry=finish()
  if(!geometry)return update
  const uniforms=group.children[first].material.uniforms
  const material=fxMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,
    vertex:`
      attribute vec3 pivot,bary;
      attribute vec4 clockFace;
      uniform float phase,time;
      uniform vec2 gust;
      varying vec3 uvw,local;
      varying vec4 info;
      void main(){
        float f=clamp((phase-clockFace.x)/clockFace.y,0.,1.);
        float role=clockFace.z;
        float start=role<.5?.29:role>2.5?.24:.13;
        float reveal=smoothstep(0.,start,f)*(1.-smoothstep(.71,1.,f));
        vec3 p=pivot+(position-pivot)*reveal;
        if(role>2.5){
          p+=normalize(position-pivot+vec3(.001))*f*f*.85;
          p.xz+=gust*.021*f*f;
        }
        uvw=bary;local=p;
        info=vec4(clockFace.w,role,f,reveal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        if(reveal<.001)gl_Position=vec4(3.,3.,1.,1.);
      }
    `,
    fragment:glass(fine)
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false;mesh.renderOrder=4;mesh.name='Prism · folded optics'
  group.add(mesh)
  if(!pairs.length)return update
  const strokes=pairs.map(pair=>pair.mount(group,uniforms,glass(fine,true)))
  return (...args)=>{update(...args as Parameters<typeof update>);for(const beat of strokes)beat()}
}
