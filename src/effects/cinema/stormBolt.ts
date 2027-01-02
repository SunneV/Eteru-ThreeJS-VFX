import * as T from 'three'

const {sin,cos,sqrt,min,max,floor,exp,PI}=Math,tau=2*PI

// Connected, adaptive-width leaders. The buffer topology is reused across
// flashes; a deterministic event seed keeps random access and export exact.
export function leaders({group,recipe,seed,density,turbulence,mod,natural,lod,detail,rand,steps,mesh},mode,parent=group){
  const extra=mode==='filaments'||mode==='rim'||mod
  const radial=mode==='filaments',rim=mode==='rim',skipping=mode==='skip'
  const mainCount=rim?6:radial?5:mode==='fork'?3:1
  const major=rim||radial?(lod>1?16:32):lod>1?64:128
  const forks=Math.floor((extra?4:mode==='fork'?8:18)*(.6+density*.51)*(natural?.59:1)*(lod>1?.49:1))
  const twig=lod>1?1:extra?2:natural?3:4
  const capacity=mainCount*(major+1+forks*(33+twig*13)+12)*(detail?2:1)
  const geo=new T.BufferGeometry()
  const coords=new Float32Array(capacity*6),tangents=new Float32Array(capacity*6),props=new Float32Array(capacity*8)
  const ix=capacity>32767?new Uint32Array(capacity*6):new Uint16Array(capacity*6)
  const attrs=[['position',coords,3],['axisL',tangents,3],['strengthL',props,4]] as const
  for(const [name,arr,sz] of attrs)geo.setAttribute(name,new T.BufferAttribute(arr,sz).setUsage(T.DynamicDrawUsage))
  geo.setIndex(new T.BufferAttribute(ix,1).setUsage(T.DynamicDrawUsage))
  mesh(parent,geo,`
      attribute vec3 axisL;
      attribute vec4 strengthL;
      void main(){
        vec3 v=position;
        float z=salt+strengthL.w+clockS*11.;
        v.x+=disorder*.009*sin(z+v.y*6.1+v.x*3.2);
        v.z+=disorder*.014*cos(z+v.y*4.8);
        v.xz+=breeze*.022*max(v.y,0.);
        vec4 mv=modelViewMatrix*vec4(v,1.);
        vec2 tangent=normalize((mat3(modelViewMatrix)*axisL).xy+vec2(.0001));
        vec2 norm=vec2(-tangent.y,tangent.x);
        float spread=abs(strengthL.x);
        mv.xy+=norm*length(modelViewMatrix[0].xyz)*strengthL.x;
        gl_Position=projectionMatrix*mv;
        q=vec2(sign(strengthL.x),strengthL.y);
        dataS=vec3(spread,strengthL.z,strengthL.w);
      }`,`
        float aa=clamp(.065+.49*fwidth(q.x),.1,.61);
        float x=abs(q.x);
        float phaseT=q.y*67.-clockS*11.+dataS.z;
        float flicker=sin(phaseT)*.63+.37*cos(phaseT*2.37);
        float vein=abs(q.x-(.29+.082*flicker)*sin(q.y*13.+dataS.z));
        float peel=exp(-vein/(.027+.48*aa))*max(.0,flicker)*.47;
        float fil=exp(-x*16.);
        float glow=exp(-x*4.1);
        float head=exp(-x*x/(aa*aa));
        float v=(.30*glow+1.15*head+.26*fil+peel)*(1.-smoothstep(.78,1.,x));
        float kink=.87+.13*sin(q.y*13.+t*13.4+dataS.z);
        col=(tint*.9+high*.1)*(.68+glow*1.3)+mix(high,vec3(1.),.52)*(head*3.71+fil)+tint*peel*3.;
        alpha=v*dataS.y*kink*powerS*min(1.0,.62*sqrt(.18/aa)+.36);
      `,{order:8})
  let last=-1,indexed=false,idx,num,rng
  const amp=.48+.68*turbulence
  const offset=()=>rng()*2.-1.
  // A trunk stays live while a fork draws its twigs. Keep separate storage
  // for the three recursion levels even when two of them have the same size.
  const allocate=n=>Array.from({length:n+1},()=>[0,0,0])
  const trunk=allocate(major),branch=allocate(32),tip=allocate(8)
  const refined=detail?allocate(2*max(major,32)):null
  const tree=(a,b,points,jitter)=>{
    const n=points.length-1
    points[0]=a;points[n]=b
    for(let step=n/2;step>=1;step/=2){
      for(let i=step;i<n;i+=step*2){
        const l=points[i-step],r=points[i+step]
        const p=points[i]
        p[0]=(l[0]+r[0])*.5+offset()*jitter
        p[1]=(l[1]+r[1])*.5+offset()*jitter*.72
        p[2]=(l[2]+r[2])*.5+offset()*jitter
      }
      jitter*=.593
    }
    return points
  }
  // The number of knots and their longitudinal profile are fixed per LOD.
  function profile(points,fade){
    const n=refined&&points.length>12?2*points.length-1:points.length
    return Array.from({length:n},(_,i)=>{
      const age=i/(n-1),k=fade?1.-age*.92:1.-.24*cos(tau*age)
      return {age,k,radius:sqrt(k)}
    })
  }
  const trunkProfile=profile(trunk,radial),forkProfile=profile(branch,true),tipProfile=profile(tip,true)
  const emit=(source,width,weight,shape,phase)=>{
    // Interpolating cubic midpoints preserve every branch junction.
    // No extra random samples are consumed when changing arc tessellation.
    const points=refined&&source.length>12?refined:source
    const length=points===source?source.length:source.length*2-1
    if(points!==source){
      points[0]=source[0]
      for(let i=1;i<source.length;i++){
        const a=source[max(0,i-2)],b=source[i-1],c=source[i],d=source[min(source.length-1,i+1)]
        const mid=points[2*i-1]
        mid[0]=(9*(b[0]+c[0])-a[0]-d[0])*.0625
        mid[1]=(9*(b[1]+c[1])-a[1]-d[1])*.0625
        mid[2]=(9*(b[2]+c[2])-a[2]-d[2])*.0625
        points[2*i]=c
      }
    }
    for(let i=0;i<length;i++){
      const p=points[i],prev=points[max(0,i-1)],next=points[min(length-1,i+1)]
      const {age,k,radius}=shape[i]
      const mid=points!==source&&i%2===1
      const thick=.011+(.77+.39*(mid?.5:rng()))*width*radius*(natural?.72:1)
      const alpha=weight*k*(.75+.47*(mid?.5:rng()))
      if(i>0&&!indexed){
        const s=num*2-2
        ix[idx++]=s;ix[idx++]=s+1;ix[idx++]=s+2;ix[idx++]=s+2;ix[idx++]=s+1;ix[idx++]=s+3
      }
      const pos=6*num,at=8*num
      coords[pos]=coords[pos+3]=p[0];coords[pos+1]=coords[pos+4]=p[1];coords[pos+2]=coords[pos+5]=p[2]
      tangents[pos]=tangents[pos+3]=next[0]-prev[0]
      tangents[pos+1]=tangents[pos+4]=next[1]-prev[1]
      tangents[pos+2]=tangents[pos+5]=next[2]-prev[2]
      props[at]=-thick;props[at+4]=thick
      props[at+1]=props[at+5]=age;props[at+2]=props[at+6]=alpha;props[at+3]=props[at+7]=phase
      num++
    }
  }
  const target=[0,0,0],leaf=[0,0,0]
  function emitBranches(main,width,phase){
    for(let j=0;j<forks;j++){
      const p=main[1+floor(rng()*(major-1))]
      const h=(.46+.88*rng())*(rim?.19:radial?.42:1.68)
      const b=tau*rng()
      target[0]=p[0]+h*cos(b)
      target[1]=p[1]+h*(skipping?offset():-.28-.94*rng())
      target[2]=p[2]+h*sin(b)
      if(!rim&&!radial)target[1]=max(.013,target[1])
      const child=tree(p,target,branch,.182*h*amp)
      emit(child,width*(.31+.32*rng()),.37+.53*rng(),forkProfile,phase)
      for(let minor=0;minor<twig;minor++){
        const start=child[2+floor(26*rng())]
        leaf[0]=start[0]+h*.42*offset();leaf[1]=start[1]-h*.49*rng();leaf[2]=start[2]+h*.28*offset()
        if(!rim&&!radial)leaf[1]=max(.013,leaf[1])
        emit(tree(start,leaf,tip,.068*h*amp),width*.27,.18+.44*rng(),tipProfile,phase)
      }
    }
  }
  const buffers=Object.values(geo.attributes) as T.BufferAttribute[]
  function bake(frame){
    idx=0;num=0
    for(let i=0;i<mainCount;i++){
      rng=rand((Math.imul(frame,7919)+Math.imul(seed,6907)+Math.imul(i,2857))>>>0)
      let A=[offset()*.57,8.35,.2],B=[0,.03,0],width=.136,rough=.59
      const a=tau*(i+rng())/mainCount
      if(radial){
        const r=.86+.44*rng(),y=.83*offset()
        A=[cos(a)*r,y,sin(a)*r]
        B=[cos(a+.32)*2.16,y+offset()*.9,sin(a+.32)*2.16]
        rough=.18;width=.057
      }else if(rim){
        const u=a+.39+.64*rng()
        A=[cos(a),sin(a),.04];B=[cos(u),sin(u),.04]
        rough=.079;width=.027
      }else if(skipping){
        const half=3.68*(recipe.take?.reach??1)
        A=[-half,2.1,0];B=[half,2.1,0];rough=.64;width=.102
      }else if(mode==='fork'){
        A=[sin(a)*4.4,6.6,cos(a)*4.4]
        B=recipe.ringedBolt?[cos(a)*1.6,.01,sin(a)*1.6]:[.0,.03,0]
        width=.087
      }else if(mode==='body'){
        A=[.04,3.8,0];B=[.0,.12,0];width=.067;rough=.43
      }else if(recipe.smoothBolt)rough=.27
      if(extra&&!rim&&!radial)width*=.56
      const main=tree(A,B,trunk,rough*amp)
      const phase=rng()*tau
      emit(main,width,extra?.72:1.04,trunkProfile,phase)
      emitBranches(main,width,phase)
    }
    for(const a of buffers){
      a.clearUpdateRanges();a.addUpdateRange(0,num*2*a.itemSize);a.needsUpdate=true
    }
    if(!indexed){
      geo.index.clearUpdateRanges();geo.index.addUpdateRange(0,idx);geo.index.needsUpdate=true
      geo.setDrawRange(0,idx)
      indexed=true
    }
  }
  steps.push(t=>{
    const frame=floor(t*(rim?7.1:radial?5.8:3.85)+seed*.013)
    if(last!==frame){bake(frame);last=frame}
  })
}

export function discharge(ctx){
  const {group,recipe,seed,mod,steps,base,assembly,flare,contact,motes}=ctx
  const horizontal=!!recipe.horizontalBolt||!!recipe.horizontalArc
  const around=!!recipe.aroundBolt
  const target=around?assembly():group
  if(around)target.position.y=2.26
  leaders(ctx,around?'filaments':horizontal?'skip':recipe.forkBolt?'fork':mod||recipe.bodyBolt?'body':'stroke',target)
  if(!horizontal&&!around){
    contact(3.75,mod?.52:1.32)
    flare(0,.15,0,3.25,{intensity:mod?.5:1.93,streak:.74})

    if(!mod)motes(group,'hit',320,2.85)
  }else if(horizontal){
    const half=3.61*(recipe.take?.reach??1)
    flare(-half,2.1,0,2.12,{intensity:1.,streak:.55});flare(half,2.1,0,2.13,{intensity:1.14,streak:.55})
  }
  steps.push(t=>{
    const age=((t*3.85+seed*.013)%1+1)%1
    const k=.48+.35*exp(-age*5.)+.35*exp(-Math.abs(age-.37)*23.)+.12*cos(t*5.7)
    base.powerS.value=(mod?.72:1.04)*k
  })
}
