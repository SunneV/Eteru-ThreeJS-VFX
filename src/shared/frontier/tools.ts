const {PI,sin,cos,max,min,round}=Math,tau=2*PI

function curves(path,{stage,random,lod}){
  const {plus,ring,mix,bend}=stage
  function arc(time,from,to,{x=0,y=0,z=.36,width=.17,duration=18,kind=0}={}){
    path(time,duration,width,bend(from,to,[x,y,z]),{kind,persist:kind===1?36:23})
  }
  function line(time,from,to,width=.12,duration=13,kind=0){
    path(time,duration,width,u=>mix(from,to,u),{kind,persist:26,div:12})
  }
  function circle(time,center,radius,{tilt=0,duration=20,width=.12,kind=0}={}){
    const sn=sin(tilt),cs=cos(tilt)
    path(time,duration,width,u=>{
      const a=u*tau
      return plus(center,radius*cos(a),radius*sin(a)*sn,radius*sin(a)*cs)
    },{kind,persist:31,div:66})
  }
  function spiral(time,from,to,r1,r2,{turns=1.7,duration=30,width=.11,kind=0,angle=0}={}){
    path(time,duration,width,u=>ring(mix(from,to,u),angle+u*tau*turns,r1+(r2-r1)*u),
      {kind,persist:32,div:round(46*max(1,Math.abs(turns)))})
  }
  function zap(t,p,q,m=1){
    const controls=[]
    for(let j=0;j<=16;j++){
      const a=j===0||j===16?0:m
      controls.push(plus(mix(p,q,j/16),(random()-.5)*a*.66,(random()-.5)*a*.48,(random()-.5)*a*.44))
    }
    path(t,10,.055*m,u=>controls[min(16,round(u*16))],{kind:3,persist:21,div:16})
    if(lod<2)for(let j=3;j<=14;j+=4){
      const o=controls[j],p2=plus(o,random()*1.25-.625,random()*.8-.52,random()-.5)
      arc(t+j*.6,o,p2,{x:.19,y:-.13,z:.14,width:.026,duration:8,kind:3})
    }
  }
  return {arc,line,circle,spiral,zap}
}

function impacts({path,puff,solid},{arc,line,spiral},context){
  const {variant,hits,wards,forged,prism,psy,lod,quality,random,stage}=context
  const {C,G,many,plus,ring,face,mix}=stage
  const rock=(t,p,v,w=.43,life=49)=>solid(t,p,v,w,prism?3:psy?4:1,life)
  function dust(t,o,d=[0,.34,0],power=1,n=14){
    const count=max(2,round(n*quality))
    for(let j=0;j<count;j++){
      const a=random()*tau,x=random()*power
      puff(t+random()*5,plus(o,.17*cos(a),.12,.17*sin(a)),plus(d,x*cos(a),random()*.87*power,x*sin(a)),(.21+.55*random())*power,1,25+random()*24)
    }
  }
  function hit(t,o=G,m=1,axis=[0,0,0]){
    if(forged)hits.push([t,o,m])
    const low=o[1]<.3
    puff(t-.6,o,[0,0,0],m*.94,2,17)
    puff(t,o,[0,0,0],m*1.52,low?3:4,24)
    const n=round((low?72:62)*quality*m)
    for(let j=0;j<n;j++){
      const a=random()*tau,z=random()*2-1,R=Math.sqrt(1-z*z),speed=(1+random()*6.2)*m
      const v=plus(axis,cos(a)*R*speed,(low?Math.abs(z)+.22:z+.35)*speed,sin(a)*R*speed)
      puff(t+random()*3.5,o,v,.008+random()*.023,0,12+random()*24)
      if(j%5===0)solid(t+random()*3,o,v.map(x=>.74*x),(.03+.091*random())*m,0,30+random()*24)
    }
    dust(t,o,axis.map(x=>.21*x),.84*m,low?16:6)
  }
  function fissure(t,p,q,s=1){
    const pts=Array.from({length:15},(_,j)=>plus(mix(p,q,j/14),s*.23*(random()-.5),0,s*.32*(random()-.5)))
    path(t,13,.057*s,u=>pts[round(u*14)],{kind:2,persist:49,div:14})
    for(let j=2;j<13;j+=4){
      dust(t+j,pts[j],[0,.27,0],.67*s,5)
      if(lod<2)line(t+j,pts[j],plus(pts[j],.64*s*(random()-.5),0,.8*s*(random()-.5)),.029,9,2)
    }
  }
  function burst(t,p=G,m=1){
    hit(t,p,m)
    many(7,a=>fissure(t+2,p,ring(p,a+.22*random(),m*(.98+random())),.82*m))
  }
  function wall(t,o=C,radius=1.64,n=6,tilt=0){
    if(forged)wards.push([t,o,radius,n,tilt])
    many(n,(a,j)=>{
      const p=face(o,a+tilt,radius,-.21),q=face(o,a+tau/n+tilt,radius,-.21)
      line(t+2*j,p,q,.059,10,1)
      line(t+j,o,p,.107,12,4)
      arc(t+j+6,p,q,{z:.7,width:.105,duration:11,kind:4})
    })
    puff(t+6,o,[0,0,0],radius,4,36)
  }
  function roar(t,p,q,m=1){
    line(t,p,q,.38*m,13)
    many(7,a=>arc(t,p,q,{
      x:.66*cos(a)*m,y:.75*sin(a)*m,z:.47*sin(a),width:.043*m,duration:17,kind:3
    }))
    hit(t+15,q,m)
  }
  const lasso=(t,p,q,h=1.05,dt=25)=>path(t,dt,.082,u=>{
    const v=mix(p,q,u),a=u*4*PI,r=h*sin(PI*u)
    return plus(v,.1*r*cos(a),r*sin(a),r*cos(a))
  },{kind:1,persist:31,div:76})
  const eddy=(t,p,h,rad,dir=1)=>many(3,a=>spiral(t,p,plus(p,0,h),.23,rad,{
    turns:dir*1.6,duration:38,width:.14,angle:a
  }))
  function slide(t,p,q,dt=20){
    line(t,p,q,.09,dt,2)
    for(let j=0;j<7;j++)dust(t+dt*j/7,mix(p,q,j/7),[0,.62,0],.7,5)
  }
  const panel=(t,p,h=3)=>{if(variant!==44||!forged)solid(t,p,[0,h,0],.82,1,60)}
  return {rock,dust,hit,fissure,burst,wall,roar,lasso,eddy,slide,panel}
}

// The native director and the Prism/Psyche scores share these positional
// tools. Adapters keep their argument order independent of the mesh builders.
export function frontierTools(batches,context){
  const {path,puff,solid}=batches
  const paths=curves(path,context)
  const {arc,line,circle,spiral,zap}=paths
  const actions=impacts(batches,paths,context)
  return {
    ...context.stage,
    path:(time,duration,width,curve,kind=0,persist,div)=>path(time,duration,width,curve,{kind,persist,div}),
    arc:(time,from,to,x=0,y,z,width,duration,kind)=>arc(time,from,to,{x,y,z,width,duration,kind}),
    line,
    circle:(time,center,radius,tilt=0,duration,width,kind)=>circle(time,center,radius,{tilt,duration,width,kind}),
    spiral:(time,from,to,r1,r2,turns=1.7,duration,width,kind,angle)=>
      spiral(time,from,to,r1,r2,{turns,duration,width,kind,angle}),
    zap,puff,solid,...actions,random:context.random
  }
}
