// Build oriented bounds once per seed. The peak bend is independent of
// the animation clock, so a moving tip cannot zoom the camera in and out.
export function silhouette(plant,direction=90,gusts=0){
  const bearing=direction*Math.PI/180
  const dx=Math.sin(bearing),dz=-Math.cos(bearing)
  const spread=Math.min(.52,Math.abs(gusts)*Math.PI/18)
  const [radius,height]=plant.extent,[x0,y0]=plant.focus
  const samples=[],spring=plant.garden.wind
  function add([x,y,z],rx=0,ry=rx,rz=rx,flex=0,rig?,turn=0,tilt=0){
    const u=Math.cos(turn),v=Math.sin(turn),c=Math.cos(tilt),s=Math.sin(tilt)
    const w=rx*rx*c*c+ry*ry*s*s,d=rz*rz,k=(rx*rx-ry*ry)*c*s
    // Symmetric matrix for the squared support of the rotated ellipsoid.
    const xx=u*u*w+v*v*d,yy=rx*rx*s*s+ry*ry*c*c,zz=v*v*w+u*u*d
    const rise=Math.max(0,Math.min(1,(y+ry)/height))
    const span=Math.hypot(x,z)/radius,root=Math.min(1,rise/.195)
    const tip=flex*spring*root
    const drive=height*spring
    const sway=rig&&rig[3]<0?0:drive*(.048*rise*rise+.013*span*root+.027*tip+1.12*(rig?.[2]??0))
    const sag=height*root*(rig?.[0]??0)
    // Fit the loaded and bare silhouettes with the same lens. The upper
    // support stays at its dry height even when the lower tips settle.
    const clearance=Math.max(0,y-ry-sag)
    const ice=height*root*((rig?.[1]??0)+.007*span*span+.006*tip)
    const drop=Math.min(clearance,ice)
    // A pendant pushed towards a low camera also descends along its arc.
    const projection=x*dx+z*dz+spread*Math.abs(z*dx-x*dz)
    const fall=drive*(.039*span*root*projection/height+.16*(rig?.[2]??0)+.011*tip)
    const down=Math.min(clearance,Math.max(0,fall))
    const roll=drive*(.006*rise+.021*tip)
    samples.push(x-x0,y-y0-sag,z,xx,yy,zz,2*u*k,2*u*v*(d-w),-2*v*k,sway,roll,down,drop)
  }
  for(const {at,radii,weight,flex=.66,rig,turn,tilt} of plant.clouds){
    add(at,radii[0]*1.17,radii[1]*1.17,radii[2]*1.17,weight+.29*flex,rig,turn,tilt)
  }
  for(const b of plant.branches){
    for(const [i,p] of b.path.entries()){
      const t=i/(b.path.length-1)
      const r=b.profile?.[i]??b.base*(1-t)+b.tip*t
      add(p,r,r,r,b.weights[i],b.rig[i])
    }
  }
  for(const {path,width,weights,rig,flex=.83} of plant.sprays){
    const w=width*.51
    for(const [i,p] of path.entries())add(p,w,w*.67,w,weights[i]+flex*.29,rig[i])
  }
  for(const a of plant.accents){
    const r=a.radius*(a.aspect??1)
    add(a.at,r,r,r,a.weight,a.rig)
  }
  for(const rock of plant.mount?.rocks??[])for(const edge of rock.facets)for(const p of edge)add(p)
  const data=new Float64Array(samples)
  return (a,b,c,wind)=>{
    const force=Math.min(2,Math.abs(wind)/2.4)
    const push=force/(1+.21*Math.max(0,force-1.10))
    const forward=a*dx+c*dz,cross=Math.abs(c*dx-a*dz)
    const ahead=(Math.max(forward,-.21*forward)+spread*cross)*push
    const side=(cross+spread*Math.abs(forward))*push
    const sink=Math.max(0,-b)
    let edge=0
    for(let i=0;i<data.length;i+=13){
      const offset=a*data[i]+b*data[i+1]+c*data[i+2]
      const r=a*a*data[i+3]+b*b*data[i+4]+c*c*data[i+5]+a*b*data[i+6]+a*c*data[i+7]+b*c*data[i+8]
      const rest=offset+Math.sqrt(Math.max(r,0))
      const bend=ahead*data[i+9]+side*data[i+10]
      const dry=bend+sink*data[i+11]*push
      const snow=.57*dry+sink*data[i+12]
      const bent=rest+Math.max(dry,snow)
      // The gust may use a small part of the border reserved for breathing room.
      edge=Math.max(edge,rest,bent*.95)
    }
    return edge
  }
}
