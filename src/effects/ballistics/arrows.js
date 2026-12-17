// Centred shaft, swept feather vanes with cut ribs, socket rings, hand-shaped
// head profiles. The mesh is shared by all arrows of a volley.
export function fletch(profile,lod,{tri,bar}){
  const {sin,cos,PI}=Math
  const fine=lod<2,coarse=lod===3,n=[14,12,8,6][lod]||12
  const bolt=profile==='bolt',width=bolt?.058:.036,end=bolt?-.73:-1.17
  const head={
    hawk:[[.17,.063],[.07,.166],[.44,.102],[.75,.001]],
    broadhead:[[.16,.077],[.004,.197],[.42,.162],[.75,.001]],
    piercer:[[.17,.063],[.29,.073],[.65,.035],[.75,.001]],
    leaf:[[.17,.05],[.21,.117],[.34,.174],[.47,.149],[.61,.083],[.75,.001]],
    bolt:[[.17,.126],[.32,.145],[.49,.129],[.75,.001]],
    moon:[[.16,.087],[.01,.22],[.36,.157],[.59,.07],[.75,.001]],
    thorn:[[.18,.081],[.06,.158],[.39,.082],[.28,.157],[.55,.09],[.75,.001]],
    crystal:[[.16,.056],[.31,.155],[.62,.08],[.75,.001]]
  }[profile]||[[.17,.061],[.3,.14],[.75,.001]]
  bar(end,.17,width,width*.92,width,width*.92,n,.24)
  bar(.032,.19,width*1.25,width*1.73,width*1.25,width*1.73,n,.86)
  bar(end-.071,end,.021,width*1.23,.021,width*1.22,n,.68)
  for(const x of [end+.014,end+.103,-.026,.108]){
    const r=width*1.44
    bar(x,x+.025,r,r,r,r,n,.95)
  }
  if(fine){
    for(let i=0;i<7;i++){
      const x=.023*i-.25
      bar(x,x+.012,width*1.11,width*1.09,width*1.11,width*1.09,7,.64)
    }
  }
  const fins=profile==='piercer'||profile==='crystal'?4:profile==='bolt'?3:2
  for(let j=0;j<fins;j++){
    const a=PI*2*j/fins
    const p=(x,r,h)=>[x,r*cos(a)-h*sin(a),r*sin(a)+h*cos(a)]
    for(let k=1;k<head.length;k++){
      const [x,y]=head[k-1],[u,v]=head[k]
      for(const sign of [-1,1]){
        const face=(q,l,r,h,m)=>{tri(q,l,r,m);tri(l,h,r,m)}
        const w=Math.min(.073,Math.abs(.75-x)*.29),z=Math.min(.073,Math.abs(.75-u)*.29)
        face(p(x,0,w*sign),p(x,y*.7,.35*w*sign),p(u,0,z*sign),p(u,v*.7,.35*z*sign),sign>0?.66:.42)
        face(p(x,y*.7,.35*w*sign),p(x,y,0),p(u,v*.7,.35*z*sign),p(u,v,0),.96)
      }
    }
  }
  bar(.19,.75,.045,.001,.045,.001,5,.82)
  for(let j=0;j<3;j++){
    const a=j*PI*2/3+.21
    const p=(x,h,t)=>[x,(width+h)*cos(a+t),(width+h)*sin(a+t)]
    const m=coarse?3:fine?15:7
    for(let i=0;i<m;i++){
      const u=i/m,v=(i+1)/m,len=bolt?.292:.482
      const root=q=>p(end+.137+len*q,0,.24*q)
      const vane=q=>p(end+.067+len*q,.123*(1-q**1.72)+.021*sin(PI*q),.24*q)
      tri(root(u),vane(u),vane(v),i%4?.64:.84)
      tri(root(u),vane(v),root(v),i%4?.54:.88)
      if(fine)tri(root(u),vane(u),vane(u+.016),.98)
    }
  }
}
