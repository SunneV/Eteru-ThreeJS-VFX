import * as T from 'three'
import {sculpt,roughBody} from '../../shared/sculpt.js'

const {sin,cos,PI}=Math,tau=2*PI
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const group=(root,x=0,y=0,z=0)=>{
  const o=new T.Group();root.add(o);o.position.set(x,y,z);return o
}

function arm(profile,side){
  return new T.CatmullRomCurve3(profile.map(([x,y])=>new T.Vector3(side*x,y,0)))
}

function chain(i){
  const a=i*tau/3+PI*.5
  const axis=new T.LineCurve3(new T.Vector3(),new T.Vector3(.82*cos(a),-1.52,.82*sin(a)))
  return new T.TubeGeometry(axis,2,.017,5,false)
}

function metalwork(mesh,count){
  const bands=new Map(),jewel=new T.OctahedronGeometry(1)
  const turn=(parent,points,type='bronze',flutes=0)=>{
    const g=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),count)
    if(flutes){
      const attr=g.attributes.position
      const weight=points.map((_,i)=>flutes*Math.sin(PI*i/(points.length-1)))
      for(let i=0;i<attr.count;i++){
        const a=tau*Math.floor(i/points.length)/count
        const s=1+weight[i%points.length]*Math.cos(a*16)
        attr.setXYZ(i,attr.getX(i)*s,attr.getY(i),attr.getZ(i)*s)
      }
      g.computeVertexNormals()
    }
    return mesh(parent,g,type)
  }
  const rim=(parent,y,rad,thick,type='bronze')=>{
    const key=rad+'|'+thick
    if(!bands.has(key))bands.set(key,new T.TorusGeometry(rad,thick,6,count))
    const band=mesh(parent,bands.get(key),type,y)
    band.rotation.x=PI/2
    return band
  }
  const gem=(parent,y,size,type='jewel')=>{
    const piece=mesh(parent,jewel,type,y)
    piece.scale.set(size,size*1.72,size);return piece
  }
  return {turn,rim,gem,jewelGeometry:jewel}
}

function goblet({turn,rim,gem,body,mesh,batch,count,flecks,glow,fine,jewelGeometry},star){
  turn(body,[[.25,1.24],[.31,1.39],[.38,1.52],[.79,1.76],[1,2.01],[1.04,2.35],[1.16,2.58],[1.11,2.58],[.97,2.27],[.81,1.98],[0,1.61]],'dark',.069)
  turn(body,[[.18,1.18],[.3,1.3],[.35,1.46],[.72,1.7],[.91,1.85],[1,2],[.88,1.97]],'bronze',.046)
  rim(body,2.55,1.14,.067);rim(body,2.59,1.12,.021,'light')
  rim(body,2.06,1.02,.054);rim(body,2.38,1.063,.041)
  gem(body,.91,.205)
  const wine=mesh(body,new T.CylinderGeometry(1.055,.9,.09,count),'plasma',2.45)
  const handle=[[1,1.83],[1.38,1.98],[1.61,2.53],[1.45,2.82],[1.17,2.69],[1.3,2.52]]
  for(const side of [-1,1]){
    const path=arm(handle,side)
    mesh(body,new T.TubeGeometry(path,34,.083,7,false),'bronze')
    gem(body,2.49,.104,'light').position.x=side*1.3
  }
  const jewel=gem(body,2.8,.34,'plasma')
  const jets=batch(new T.SphereGeometry(1,7,5),'light',450,body)
  const rays=batch(jewelGeometry,'light',12,body)
  // The textured bands follow the parent transform. Their local matrices are static.
  flecks.begin()
  for(let j=0;j<16;j++){
    const a=j*tau/16
    flecks.add(1.03*cos(a),2.235,1.03*sin(a),.108,.185,.108,0,-a)
    flecks.add(.71*cos(a),1.729,.71*sin(a),.078,.36,.078,0,-a,-.89)
  }
  if(!star)rays.begin()
  return (p,t,kit)=>{
    body.position.y=.12+.48*ease(p,0,.26)-.39*ease(p,.72,.95)+.072*sin(t*2.35)
    body.rotation.y=.27*sin(t*1.52)
    wine.position.y=2.24+.29*ease(p,.08,.56)
    jets.begin()
    if(star)rays.begin()
    const fill=ease(p,.08,.49)*(1-ease(p,.68,.97))
    const lift=ease(p,.31,.71)
    const y=2.62+1.23*lift
    jewel.position.y=y;jewel.scale.setScalar(star?.57*fill:.255*fill)
    jewel.rotation.set(t,t*1.7,.32)
    if(star)for(let i=0;i<10;i++){
      const a=i*PI/5+t*.63
      rays.add(.76*cos(a)*lift,y+.76*sin(a)*lift,.12*sin(3*a),.108*fill,(i%2?.26:.86)*fill,.098,0,0,a-PI/2)
    }
    const top=body.position.y
    const {arc,ribbon,hor,polar,flare}=kit
    const bowl=[0,top+2.55,0],core=[0,top+y,0]
    if(star){
      for(let i=0;i<5;i++){
        const a=t*.63+i*tau/5
        const at=f=>hor(bowl,(1-f)*1.13,a-f*3.71,(y-2.55)*f)
        ribbon(at,.112*fill,3.8,t+i)
        const end=polar(core,1.62*lift,a)
        flare(end,.47*fill,fill)
        ribbon(f=>polar(core,1.54*lift*f,a+.67*(1-f),.14*sin(PI*f)),.129*fill,1.6,t+i)
      }
    }
    const flow=ease(p,.23,.61),end=ease(p,.67,.982),landing=ease(p,.611,.731)
    for(let j=0;j<9;j++){
      const a=j*2.4+.22*sin(4*t+j)-body.rotation.y
      const distance=.67+.34*sin(9*j)
      const spill=f=>{
        const x=end+(flow-end)*f
        return hor(bowl,1.09+x*distance,a+.14*x*sin(j+7*x),.45*x-(2.92+top)*x*x)
      }
      ribbon(spill,(star?.051:.127)*(flow-end),2.28,t+j)
      const q=spill(1)
      if(flow>.99){
        const r=(t*1.18+j*.371)%1
        arc([q[0],.128,q[2]],.083+.48*r,0,tau,{width:.039,brightness:sin(r*PI)*(1-end)*landing,tilt:PI/2})
      }
    }
    glow.add(0,top+y,.39,fill*(star?2.54:1.55))
    glow.add(0,top+2.67,.62,1.97*fill,.73*fill)
    const samples=fine?42:19
    if(p>.24&&p<1)for(let j=0;j<9;j++){
      const a=j*2.4+.22*sin(4*t+j),distance=.67+.34*sin(9*j)
      for(let i=0;i<samples;i++){
        const f=(i/samples+t*.91+j*.13)%1
        const d=1.09+f*distance+.039*sin(31*f+j)
        const b=a+.14*f*sin(j+f*7)
        const w=(.047+.017*sin(17*f+3*t+j))*(1-f*.68)*ease(p,.24+.31*f,.41+.32*f)*(1-ease(p,.66+.16*f,.94+.06*f))
        jets.add(d*cos(b),2.55+.45*f-(2.92+top)*f*f,d*sin(b),w,w*(1+4*f),w)
      }
    }
    const fade=1-ease(p,.44,.74)
    if(fade)for(let i=0;i<46;i++){
      const u=(t*.68+i*.619)%1,a=i*4.44+u*3.4
      const d=(1-u)*(.92+.36*sin(i))
      const size=.056*(.7+.3*sin(6*i))*sin(PI*u)**.43*fade
      jets.add(d*cos(a),5.05-2.49*u*u,d*sin(a),size,size*(1+u*2),size)
    }
  }
}

function balance({turn,rim,gem,body,base,mesh,batch,flecks,glow,jewelGeometry},tribute){
  base.scale.y=1.26
  turn(body,[[.24,1.43],[.16,1.75],[.12,2.96],[.26,3.36],[.14,3.42],[0,4.52]],'dark',.09)
  for(const y of [1.61,2.97,3.1,3.35])rim(body,y,.192,.041)
  const beam=group(body,0,3.46)
  const axle=mesh(body,new T.TorusGeometry(.35,.068,7,36),'bronze',3.46)
  axle.position.z=.2
  gem(body,3.46,.21,'light').position.z=.27
  const bowls=[]
  const coinGeo=new T.CylinderGeometry(1,1,1,12)
  const coins=batch(coinGeo,'bronze',32,body)
  const arms=[[0,0],[.43,.17],[1.34,.04],[2.12,.14],[2.27,.36]]
  const chains=[0,1,2].map(chain)
  for(const side of [-1,1]){
    const path=arm(arms,side)
    mesh(beam,new T.TubeGeometry(path,24,.096,7,false),'bronze')
    const bowl=group(beam,side*2.12,.13)
    bowls.push(bowl)
    turn(bowl,[[0,-1.92],[.28,-1.88],[.68,-1.71],[.85,-1.52],[.81,-1.52],[.54,-1.72],[0,-1.81]],'bronze',.055)
    rim(bowl,-1.52,.83,.035,'light')
    for(const geometry of chains)mesh(bowl,geometry,'bronze')
    if(!tribute){
      const relic=gem(bowl,-1.18,side<0?.39:.254,side<0?'jewel':'plasma')
      relic.rotation.z=.29*side
    }
  }
  const cx=[],cy=[],cs=[],sn=[]
  const pan=(j,x,y,z=0)=>[cx[j]+x*cs[j]-y*sn[j],cy[j]+x*sn[j]+y*cs[j],z]
  const charge=batch(jewelGeometry,'plasma',96,body)
  if(tribute)charge.begin()
  else coins.begin()
  return (p,t,kit)=>{
    const {ribbon,flare,arc,stroke,sub}=kit
    // The weight follows the coins arriving in the pan. The bowls
    // counter-rotate around the beam and carry their own attachments.
    const turn=tribute?ease(p,.189,.819):ease(p,.31,.63)
    const swing=Math.max(0,p-(tribute?.71:.63))
    const angle=(tribute?1:-1)*(.288-.596*turn+.117*sin(42*swing)*Math.exp(-9*swing))
    body.rotation.y=.27*sin(t*.86)
    const c=cos(body.rotation.y),s=sin(body.rotation.y)
    const world=([x,y,z]:readonly number[])=>[x*c+z*s,y,z*c-x*s]
    beam.rotation.z=angle
    flecks.begin()
    if(tribute)coins.begin()
    else charge.begin()
    for(let j=0;j<2;j++){
      const side=j?1:-1,bowl=bowls[j]
      bowl.rotation.z=-angle+.047*sin(t*4.28+side)+side*.063*sin(23*swing)*Math.exp(-9*swing)
      const sway=angle+bowl.rotation.z
      cx[j]=side*2.12*cos(angle)-.13*sin(angle)
      cy[j]=3.46+side*2.12*sin(angle)+.13*cos(angle)
      cs[j]=cos(sway);sn[j]=sin(sway)
      const light=world(pan(j,0,-1.15))
      glow.add(...light,1.14,1.14)
      for(let i=0;i<3;i++){
        const a=i*tau/3+PI*.5,x=cos(a),z=sin(a)
        for(let k=1;k<=15;k++){
          const f=k/15
          flecks.add(...pan(j,.82*f*x,-1.52*f,.82*f*z),.037,.061,.035,0,t+i)
        }
      }
      const ringPhase=ease(p,.23+.24*j,.43+.24*j)
      arc([light[0],.133,light[2]],.56+ringPhase,0,tau,{width:.067,brightness:.79*sin(PI*ringPhase),tilt:PI/2})
      if(tribute)continue
      const rise=ease(p,.17,.63)
      for(let i=0;i<4;i++){
        const at=f=>{
          const a=t*(j?2.36:-.79)+i*PI*.5+f*3.4
          const d=(j?.33:.54)*sin(PI*f)
          return world(pan(j,d*cos(a),-1.71+f*(j?.47+rise*1.77:1.07),d*sin(a)))
        }
        ribbon(at,(j?.077+.092*rise:.069),2.52,t+i)
      }
      if(j){
        for(let i=0;i<84;i++){
          const f=(t*.77+i*.618)%1,a=i*2.43+f*3.6
          const d=.33*(1-f),w=.066*sin(PI*f)
          charge.add(...pan(j,d*cos(a),-1.59+f*2.13*rise,d*sin(a)),w,w*3.4,w,0,a,.13*sin(i))
        }
        flare(light,1.03+rise*.83,.88)
        const apex=world(pan(j,0,-1.71+.47+rise*1.77))
        stroke(23,.084*rise,.76,f=>sub(apex,-apex[0]*f,.88*sin(PI*f)+(3.46-apex[1])*f,-apex[2]*f))
      }
    }
    if(tribute)for(let i=0;i<19;i++){
      const start=.08+.029*i,f=ease(p,start,start+.281)
      const x=(i%3-1)*.233,z=.24*sin(i*12.32),row=Math.floor(i/3)
      const from=pan(0,x,-1.72+.049*(6-row),z),to=pan(1,x,-1.72+.049*row,z)
      const path=g=>[from[0]+g*(to[0]-from[0]),from[1]+g*(to[1]-from[1])+sin(PI*g)*(2.21+.53*sin(i*31)),z+.33*sin(PI*g)]
      const pos=path(f)
      coins.add(...pos,.147,.049,.147,.21*sin(f*PI)+4*PI*f,i,3*PI*f)
      const tail=Math.max(0,f-.24)
      if(f>0&&f<1)stroke(17,.047*sin(f*PI),.89,x=>world(path(f*(1-x)+tail*x)),.88)
      flare(world(to),.61,Math.exp(-((p-start-.281)**2)*3151))
    }
  }
}

export function reliquary(root,r){
  const {mesh,batch,fine,start,shade,glow}=sculpt(root,r)
  const mode=r.reliquaryMode
  const cup=mode==='cup'||mode==='cup-star',star=mode==='cup-star',tribute=mode==='tribute'
  const body=group(root),count=fine?64:32
  const shapes=metalwork(mesh,count)
  const {turn,rim}=shapes
  const sparks=batch(roughBody(0,r.id),'light',fine?320:100)
  const flecks=batch(roughBody(0,r.seed),'bronze',150,body)
  const base=turn(body,[[0,0],[.86,0],[.89,.07],[.83,.13],[.73,.14],[.68,.22],[.36,.34],[.24,.42],[.15,.62],[.1,1.08],[.17,1.18],[.29,1.27]])
  rim(body,.145,.755,.022,'light')
  rim(body,.33,.41,.054)
  const build={...shapes,body,base,mesh,batch,flecks,glow,fine,count}
  const pose=cup?goblet(build,star):balance(build,tribute)
  return (t,wx,wz,kit)=>{
    const p=t/r.duration
    start(t,p);sparks.begin()
    pose(p,t,kit)
    shade.add(.08,.046,0,3.32,2.47,1,-PI/2)
    if(!cup)for(const d of [-1,1])shade.add(2*d,.04,0,2.6,1.94,1,-PI/2)
    const n=Math.min(fine?285:75,Math.round(185*r.density))
    for(let i=0;i<n;i++){
      const u=(t*(.22+.087*cos(i))+i*.618)%1
      const a=i*17.53+u*(1.14+sin(i)),rad=(cup?.96:1.84)+.4*sin(i*4.15+u*6)+u*.8
      const w=(.012+.009*sin(73*i))*sin(PI*u)
      sparks.add(rad*cos(a)+wx*.063*u,.14+4.43*u,rad*sin(a)+wz*.07*u,w,w*(2.4+sin(i)),w,u,i,a*.15)
    }
  }
}
