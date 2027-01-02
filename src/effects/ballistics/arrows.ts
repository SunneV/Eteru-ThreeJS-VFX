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
  bar({ax:end,bx:.17,ay:width,by:width*.92,az:width,bz:width*.92,sides:n,material:.24})
  bar({ax:.032,bx:.19,ay:width*1.25,by:width*1.73,az:width*1.25,bz:width*1.73,sides:n,material:.86})
  bar({ax:end-.071,bx:end,ay:.021,by:width*1.23,az:.021,bz:width*1.22,sides:n,material:.68})
  for(const x of [end+.014,end+.103,-.026,.108]){
    const r=width*1.44
    bar({ax:x,bx:x+.025,ay:r,by:r,az:r,bz:r,sides:n,material:.95})
  }
  if(fine){
    for(let i=0;i<7;i++){
      const x=.023*i-.25
      bar({ax:x,bx:x+.012,ay:width*1.11,by:width*1.09,az:width*1.11,bz:width*1.09,sides:7,material:.64})
    }
  }
  function face(start,edge,tip,corner,material){
    tri(start,edge,tip,material)
    tri(edge,corner,tip,material)
  }
  const fins=profile==='piercer'||profile==='crystal'?4:profile==='bolt'?3:2
  for(let j=0;j<fins;j++){
    const a=PI*2*j/fins
    const c=cos(a),s=sin(a)
    const p=(x,r,h)=>[x,r*c-h*s,r*s+h*c]
    // Both sides meet at the cutting edge. Adjacent spans share the same
    // projected profile, including the bevel at 70 percent of the radius.
    function profileAt([x,y]){
      const w=Math.min(.073,Math.abs(.75-x)*.29)
      return {back:p(x,0,-w),lower:p(x,y*.7,-.35*w),edge:p(x,y,0),upper:p(x,y*.7,.35*w),front:p(x,0,w)}
    }
    let left=profileAt(head[0])
    for(let k=1;k<head.length;k++){
      const right=profileAt(head[k])
      face(left.back,left.lower,right.back,right.lower,.42)
      face(left.lower,left.edge,right.lower,right.edge,.96)
      face(left.front,left.upper,right.front,right.upper,.66)
      face(left.upper,left.edge,right.upper,right.edge,.96)
      left=right
    }
  }
  bar({ax:.19,bx:.75,ay:.045,by:.001,az:.045,bz:.001,sides:5,material:.82})
  for(let j=0;j<3;j++){
    const a=j*PI*2/3+.21
    const p=(x,h,t)=>[x,(width+h)*cos(a+t),(width+h)*sin(a+t)]
    const m=coarse?3:fine?15:7,len=bolt?.292:.482
    const root=q=>p(end+.137+len*q,0,.24*q)
    const vane=q=>p(end+.067+len*q,.123*(1-q**1.72)+.021*sin(PI*q),.24*q)
    let stem=root(0),edge=vane(0)
    for(let i=0;i<m;i++){
      const v=(i+1)/m,nextEdge=vane(v),nextStem=root(v)
      tri(stem,edge,nextEdge,i%4?.64:.84)
      tri(stem,nextEdge,nextStem,i%4?.54:.88)
      if(fine)tri(stem,edge,vane(i/m+.016),.98)
      stem=nextStem;edge=nextEdge
    }
  }
}
