import * as T from 'three'
import {sculpt,roughBody} from '../../shared/sculpt.js'

const {sin,cos,PI}=Math,tau=2*PI
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const group=(root,x=0,y=0,z=0)=>{
  const o=new T.Group();root.add(o);o.position.set(x,y,z);return o
}
export function reliquary(root,r){
  const {mesh,batch,fine,start,shade,glow}=sculpt(root,r)
  const cup=r.id===2711||r.id===2778,star=r.id===2778,tribute=r.id===2732
  const body=group(root),count=fine?64:32
  const turn=(parent,points,type='bronze',flutes=0)=>{
    const g=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),count)
    if(flutes){
      const attr=g.attributes.position
      for(let i=0;i<attr.count;i++){
        const a=tau*Math.floor(i/points.length)/count
        const s=1+flutes*Math.sin(PI*(i%points.length)/(points.length-1))*Math.cos(a*16)
        attr.setXYZ(i,attr.getX(i)*s,attr.getY(i),attr.getZ(i)*s)
      }
      g.computeVertexNormals()
    }
    return mesh(parent,g,type)
  }
  const rim=(parent,y,rad,thick,type='bronze')=>{
    const band=mesh(parent,new T.TorusGeometry(rad,thick,6,count),type,y)
    band.rotation.x=PI/2
    return band
  }
  const gem=(parent,y,size,type='jewel')=>{
    const piece=mesh(parent,new T.OctahedronGeometry(1),type,y)
    piece.scale.set(size,size*1.72,size);return piece
  }
  const sparks=batch(roughBody(0,r.id),'light',fine?320:100)
  const flecks=batch(roughBody(0,r.seed),'bronze',150,body)
  const base=turn(body,[[0,0],[.86,0],[.89,.07],[.83,.13],[.73,.14],[.68,.22],[.36,.34],[.24,.42],[.15,.62],[.1,1.08],[.17,1.18],[.29,1.27]])
  rim(body,.145,.755,.022,'light')
  rim(body,.33,.41,.054)
  let pose
  if(cup){
    turn(body,[[.25,1.24],[.31,1.39],[.38,1.52],[.79,1.76],[1,2.01],[1.04,2.35],[1.16,2.58],[1.11,2.58],[.97,2.27],[.81,1.98],[0,1.61]],'dark',.069)
    turn(body,[[.18,1.18],[.3,1.3],[.35,1.46],[.72,1.7],[.91,1.85],[1,2],[.88,1.97]],'bronze',.046)
    rim(body,2.55,1.14,.067);rim(body,2.59,1.12,.021,'light')
    rim(body,2.06,1.02,.054);rim(body,2.38,1.063,.041)
    gem(body,.91,.205)
    const wine=mesh(body,new T.CylinderGeometry(1.055,.9,.09,count),'plasma',2.45)
    for(const side of [-1,1]){
      const points=[[1,1.83],[1.38,1.98],[1.61,2.53],[1.45,2.82],[1.17,2.69],[1.3,2.52]]
      const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x*side,y,0)))
      mesh(body,new T.TubeGeometry(path,34,.083,7,false),'bronze')
      gem(body,2.49,.104,'light').position.x=side*1.3
    }
    const jewel=gem(body,2.8,.34,'plasma')
    const jets=batch(new T.SphereGeometry(1,7,5),'light',450,body)
    const rays=batch(new T.OctahedronGeometry(1),'light',12,body)
    pose=(p,t)=>{
      body.position.y=.12+.48*ease(p,0,.26)-.39*ease(p,.72,.95)+.072*sin(t*2.35)
      body.rotation.y=.27*sin(t*1.52)
      wine.position.y=2.24+.29*ease(p,.08,.56)
      for(let j=0;j<16;j++){
        const a=j*tau/16
        flecks.add(1.03*cos(a),2.235,1.03*sin(a),.108,.185,.108,0,-a)
        flecks.add(.71*cos(a),1.729,.71*sin(a),.078,.36,.078,0,-a,-.89)
      }
      jets.begin();rays.begin()
      const fill=ease(p,.08,.49)*(1-ease(p,.68,.97))
      const lift=ease(p,.31,.71)
      const y=2.62+1.23*lift
      jewel.position.y=y;jewel.scale.setScalar(star?.57*fill:.255*fill)
      jewel.rotation.set(t,t*1.7,.32)
      if(star)for(let i=0;i<8;i++){
        const a=i*PI/4+t*.63
        rays.add(.68*cos(a)*lift,y+.68*sin(a)*lift,.12*sin(3*a),.108*fill,(i%2?.54:.91)*fill,.098,0,0,a-PI/2)
      }
      const top=body.position.y
      glow.add(0,top+y,.39,fill*(star?2.54:1.55))
      glow.add(0,top+2.67,.62,1.97*fill,.73*fill)
      for(let j=0;j<9;j++){
        const a=j*2.4+.22*sin(4*t+j)
        for(let i=0;i<(fine?42:19);i++){
          const f=(i/(fine?42:19)+t*.91+j*.13)%1
          const d=1.09+f*(.67+.34*sin(9*j))+.039*sin(31*f+j)
          const b=a+.14*f*sin(j+f*7)
          const w=(.047+.017*sin(17*f+3*t+j))*(1-f*.68)*ease(p,.24+.31*f,.41+.32*f)*(1-ease(p,.66+.16*f,.94+.06*f))
          jets.add(d*cos(b),2.55+.45*f-(2.92+top)*f*f,d*sin(b),w,w*(1+4*f),w)
        }
      }
      for(let i=0;i<46;i++){
        const u=(t*.68+i*.619)%1,a=i*4.44+u*3.4
        const d=(1-u)*(.92+.36*sin(i))
        const size=.056*(.7+.3*sin(6*i))*(1-ease(p,.44,.74))
        jets.add(d*cos(a),5.05-2.49*u*u,d*sin(a),size,size*(1+u*2),size)
      }
    }
  }else{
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
    for(const side of [-1,1]){
      const path=new T.CatmullRomCurve3([[0,0],[.43,.17],[1.34,.04],[2.12,.14],[2.27,.36]].map(([x,y])=>new T.Vector3(side*x,y,0)))
      mesh(beam,new T.TubeGeometry(path,24,.096,7,false),'bronze')
      const bowl=group(beam,side*2.12,.13)
      bowls.push(bowl)
      turn(bowl,[[0,-1.92],[.28,-1.88],[.68,-1.71],[.85,-1.52],[.81,-1.52],[.54,-1.72],[0,-1.81]],'bronze',.055)
      rim(bowl,-1.52,.83,.035,'light')
      for(let i=0;i<3;i++){
        const a=i*tau/3+PI*.5
        const chain=new T.LineCurve3(new T.Vector3(),new T.Vector3(.82*cos(a),-1.52,.82*sin(a)))
        mesh(bowl,new T.TubeGeometry(chain,2,.017,5,false),'bronze')
      }
      if(!tribute){
        const relic=gem(bowl,-1.18,side<0?.39:.254,side<0?'jewel':'plasma')
        relic.rotation.z=.29*side
      }
    }
    pose=(p,t)=>{
      const turn=ease(p,.24,.68)
      const angle=(tribute?1:-1)*(.288-.596*turn+.082*sin(19*t)*Math.exp(-Math.abs(p-.64)*11))
      body.rotation.y=.26*sin(t*.86)
      beam.rotation.z=angle
      coins.begin()
      for(let j=0;j<2;j++){
        const side=j?1:-1,bowl=bowls[j]
        bowl.rotation.z=-angle+.071*sin(t*4.28+side)
        const y=3.46+side*2.12*sin(angle)
        glow.add(side*2.12*cos(angle),y-1.15,.59,.98)
        for(let i=0;i<3;i++)for(let k=1;k<=15;k++){
          const f=k/15,a=i*tau/3+PI*.5
          flecks.add(side*2.12*cos(angle)-.13*sin(angle)+.82*f*cos(a)+f*1.52*sin(angle+bowl.rotation.z),
            y+.13*cos(angle)-1.52*f,.82*f*sin(a),.037,.061,.035,0,t+i)
        }
      }
      if(tribute)for(let i=0;i<19;i++){
        const f=ease(p,.08+.029*i,.361+.029*i),x=(f*2-1)*2.12
        const y=2.01+x*sin(angle)+(.08+.024*i)+sin(PI*f)*(2.18+.53*sin(i*31))
        const z=sin(i*12.32)*.32
        coins.add(x*cos(angle),y,z,.157,.052,.157,.3+13*f,i,9.42*f)
        sparks.add(x*cos(angle),y+.06,z+.1,.036,.085,.04,t,i)
      }
    }
  }
  return (t,wx,wz)=>{
    const p=t/r.duration
    start(t,p);sparks.begin();flecks.begin()
    pose(p,t)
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
