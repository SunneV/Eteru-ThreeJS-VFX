import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {mulberry32} from '../../core/rng.js'
import {forceContacts} from '../../shared/forceContacts.js'
import {wingGive} from '../../shared/wingGive.js'
import {wingCarry,wingFlight} from '../../shared/wings/index.js'
import {prismFacets} from './facets.js'
import {prismScore} from './score.js'

const C=[0,2.24,0],reach=4.32,{max,min,exp,sin,cos,hypot,PI}=Math
const contactsOf=forceContacts((s,tools)=>prismScore(s.script,tools))
const cuesOf=script=>script.split(' ').map(cue=>[cue[0],Number(cue.slice(1))])

// When a pair of wings lives, in seconds from its cue. The heaviest stroke lands
// on the hardest contact the wings can reach. Without one it lands on the next
// gesture, else the seed places it. Crystal breaks after its last stroke, or as
// soon as another gesture follows the blow: that one gets the stage to itself.
export function wingScore(r,from){
  const second=100/r.duration,within=at=>at>from+.42*second&&at<from+1.9*second
  const hard=contactsOf({...r,loop:false}).sort((a,b)=>b.power-a.power).map(e=>100*e.at).filter(within)
  const next=cuesOf(r.script).map(cue=>cue[1]).filter(at=>within(at)&&at<from+1.1*second)
  // A blow that comes at once would tear closed wings open: they start to unfold
  // before their cue then.
  const blow=hard[0]??next[0],since=blow===undefined?from:max(0,min(from,blow-.88*second)),until=min(98,max(from+46,blow===undefined?0:blow+.62*second))
  const seconds=(until-since)/second,hit=blow===undefined?undefined:(blow-since)/second
  const leaves=max(seconds-.56,hit===undefined?0:hit+.2),after=blow===undefined?undefined:cuesOf(r.script).map(cue=>cue[1]).find(at=>at>blow+.05*second)
  const breaks=after===undefined?9:max(hit+.17,(after-since)/second+.06)
  return {from,since,until,seconds,hit,leaves,breaks}
}

// A crystal blade is the folded plate of the other gestures on a three sided
// spar. It is cut across at several places, there it can give.
function blade(facets,fine,tip,width){
  const {foil,tri,frame,add}=facets,d=add(tip,C,-1),[u,v]=frame(C,tip),plate={pivot:C,start:0,life:1,role:4}
  foil(0,C,tip,width,1,4)
  const cuts=fine?[[.02,.62],[.3,.86],[.58,.74],[.84,.5]]:[[.02,.62],[.5,.8],[.84,.5]]
  const at=(k,i,w)=>add(add(add(C,d,k),u,cos((i/3+.125)*2*PI)*w*width),v,sin((i/3+.125)*2*PI)*w*width)
  for(let i=0;i<3;i++){
    const tone=[.24,.68,.47][i]
    for(let k=1;k<cuts.length;k++){
      const [a,b]=[cuts[k-1],cuts[k]].map(([k,w])=>[at(k,i,w),at(k,i+1,w)])
      tri(a[0],a[1],b[0],plate,tone);tri(a[1],b[1],b[0],plate,tone+.09)
    }
    const [k,w]=cuts.at(-1)
    tri(at(k,i,w),at(k,i+1,w),at(1.13,0,0),plate,tone+.24)
  }
}

export function crystalWings(r,from,{fine,lod}){
  const {since,until,seconds,hit,leaves,breaks:torn}=wingScore(r,from),seed=(r.seed??r.id??1)+31*from
  // Crystal is heavy: slow strokes, and the front edge runs into a hard stop.
  const flight=wingFlight({seed,seconds,opens:.01,hits:hit===undefined?[]:[hit],leaves,size:4.7,lead:.62,trail:-.47,swing:.68,loose:.34,low:-.02,high:1.36})
  const {strokes,unfolds,limp}=flight.plan,roll=mulberry32(seed*7919+5),second=100/r.duration
  const facets=prismFacets(fine),blades=[],chips=[]
  // `v` says which feather of the wing it is, 0 at the front edge.
  function quill(at,tip,width,v){
    const first=facets.size()
    blade(facets,fine,tip,width)
    blades.push({first,last:facets.size(),tip,v,born:(at-since)/second,salt:roll(),long:hypot(...tip.map((x,i)=>x-C[i]))})
  }
  function spread(){
    for(const s of [-1,1])for(let j=0;j<7;j++)quill(since+j,[s*(3.52-.21*j),4.75-.61*j,-.5+.25*j],.42,j/6)
  }
  // Splinters chime off the outer edges when a stroke comes to its stop.
  function splinters(){
    const many=[5,3,2,1][lod],stops=strokes.filter(([at])=>at>.1).map(([at,,power])=>[at-.03,power])
    if(stops.every(([at])=>at-unfolds>.3))stops.push([unfolds*1.05,.5])
    for(const [at,power] of stops)for(const b of blades)for(let n=0;n<Math.round(many*power+roll()-.5);n++){
      const s=.42+.6*roll(),wide=.28*(1-.6*s)*(roll()<.5?-1:1),[u]=facets.frame(C,b.tip)
      const rest=C.map((x,i)=>x+(b.tip[i]-x)*s+u[i]*wide),size=.045+.10*roll()**2
      if(at+.09*b.v<leaves+.25)chips.push({rest,s,v:b.v,born:at+.09*b.v+.05*roll(),size,salt:roll()})
    }
  }
  function finish(){
    splinters()
    const geometry=facets.finish(),n=geometry.attributes.position.count,m=chips.length*6,total=n+m
    const grown=(name,size)=>{const data=new Float32Array(total*size);if(geometry.attributes[name])data.set(geometry.attributes[name].array);return data}
    const position=grown('position',3),bary=grown('bary',3),stage=grown('clockFace',4),pivot=new Float32Array(total*4),quills=new Float32Array(total*3)
    for(const {first,last,tip,v,born,salt,long} of blades)for(let i=first;i<last;i+=3){
      const mid=[0,1,2].map(c=>(position[3*i+c]+position[3*i+3+c]+position[3*i+6+c])/3),along=p=>min(1.15,hypot(...p.map((x,c)=>x-C[c]))/long)
      // Outer facets go first, neighbours let go of each other at their own time.
      const own=mulberry32(i*31+seed)(),s=along(mid),breaks=min(leaves+(limp?.3:.24),torn)+.2*(1-s)+.16*own
      for(let k=i;k<i+3;k++){
        pivot.set([...mid,s],4*k)
        quills.set([along([position[3*k],position[3*k+1],position[3*k+2]]),v,.5*salt+.5*own],3*k)
        stage[4*k]=born;stage[4*k+1]=breaks
      }
    }
    chips.forEach(({rest,s,v,born,size,salt},j)=>{
      const flat=[[-.5,-.6,0],[.55,-.4,.2],[.1,1.5,0],[.55,-.4,.2],[-.5,-.6,0],[.1,-.2,-.55]]
      flat.forEach((p,k)=>{
        const i=n+6*j+k
        position.set(p.map(x=>x*size),3*i);bary[3*i+k%3]=1
        pivot.set([...rest,s],4*i);quills.set([s,v,salt],3*i);stage.set([born,.62+.5*salt,5,k<3?.86:.44],4*i)
      })
    })
    geometry.dispose()
    const out=new T.BufferGeometry()
    for(const [name,data,size] of [['position',position,3],['bary',bary,3],['pivot',pivot,4],['quill',quills,3],['clockFace',stage,4]] as const)out.setAttribute(name,new T.Float32BufferAttribute(data,size))
    return out
  }
  // Hard things ring when they stop: a short tremor that runs to the tips.
  const ring=t=>strokes.reduce((sum,[at,,power])=>{const age=t-at+.01;return age>0&&age<.7?sum+power*.045*exp(-8*age)*sin(46*age):sum},0)
  return {from,until,quill,spread,mount(group,uniforms,fragment){
    const chime={value:0}
    const material=fxMaterial({side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,
      uniforms:{...uniforms,...flight.uniforms,since:{value:since},span:{value:r.duration},chime},vertex:carried(fine),fragment})
    const mesh=new T.Mesh(finish(),material)
    mesh.frustumCulled=false;mesh.renderOrder=4;mesh.name='Prism · crystal wings'
    group.add(mesh)
    return ()=>{
      const t=(uniforms.phase.value-since)/second
      mesh.visible=t>0&&t<seconds+1.2
      chime.value=ring(t)
    }
  }}
}

const carried=fine=>`
  attribute vec3 bary,quill;
  attribute vec4 pivot,clockFace;
  uniform float phase,since,span,chime;
  uniform vec2 gust;
  varying vec3 uvw,local;
  varying vec4 info;
  varying vec2 beat;
  ${wingCarry('wing',fine)}${wingGive('wing',{bend:.42,close:.14,part:.25})}
  vec3 tumbled(vec3 q,float a,float b){
    q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;
    q.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*q.xy;
    return q;
  }
  void main(){
    const vec3 core=vec3(0.,2.24,0.);
    const float reach=${reach.toFixed(2)};
    float t=(phase-since)*.01*span,s=quill.x,v=quill.y,salt=quill.z,side=pivot.x<0.?-1.:1.;
    float back=.08*v,late=t-back,shown=1.,heat=0.;
    vec3 p;
    if(clockFace.z<4.5){
      shown=smoothstep(clockFace.x,clockFace.x+.24,t);
      vec3 q=core+(position-core)*mix(.2,1.,shown);
      float a=chime*side*s*s*(1.+.5*sin(v*9.));
      q.xy=core.xy+mat2(cos(a),sin(a),-sin(a),cos(a))*(q.xy-core.xy);
      float age=max(0.,t-clockFace.y),then=t-age;
      p=wingGive(q,core,side,reach,min(1.,s),v,then,back);
      heat=wingFlush(s,late);
      if(age>0.){
        // A facet that broke out keeps the speed the wing gave it.
        vec3 c=wingGive(pivot.xyz,core,side,reach,min(1.,pivot.w),v,then,back);
        vec3 speed=(c-wingGive(pivot.xyz,core,side,reach,min(1.,pivot.w),v,then-.05,back))*10.+normalize(c-core)*(.5+1.3*salt);
        p=c+tumbled(p-c,age*(2.+9.*salt),age*(5.-9.*fract(salt*7.)))*(1.-smoothstep(.1,.56,age));
        p+=speed*(1.-exp(-2.2*age))*.45+vec3(gust.x*.03,-3.1,gust.y*.03)*age*age;
        heat=mix(heat,.5+.5*sin(age*(24.+16.*salt)),min(1.,age*6.));
        shown*=1.-smoothstep(.34,.58,age);
      }
    }else{
      float age=t-clockFace.x;
      shown=step(0.,age)*(1.-smoothstep(.45*clockFace.y,clockFace.y,age));
      float born=t-max(0.,age);
      p=wingGive(pivot.xyz,core,side,reach,min(1.,pivot.w),v,born,back);
      p+=(p-wingGive(pivot.xyz,core,side,reach,min(1.,pivot.w),v,born-.04,back))*7.*(1.-exp(-3.4*max(0.,age)));
      p+=vec3(gust.x*.03,-3.6,gust.y*.03)*age*age+normalize(pivot.xyz-core)*age*(.3+salt);
      p+=tumbled(position*shown,age*(7.+14.*salt),age*(9.-16.*fract(salt*5.)));
      heat=.5+.5*sin(age*(30.+20.*salt));
    }
    // Plates that swing to the viewer would turn into slabs before the lens.
    p.z=core.z+(p.z-core.z)*(clockFace.z<4.5?.6:.8);
    p.y=max(.04,p.y);
    uvw=bary;local=p;
    beat=vec2(heat,clockFace.z<4.5?s:1.);
    // The glint that crosses a facet once goes with the heat of a stroke.
    info=vec4(clockFace.w,4.,.54-.1*min(1.,heat),shown);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    if(shown<.001||t<0.)gl_Position=vec4(3.,3.,1.,1.);
  }
`
