import {buildGeometry} from '../../core/geometry/attributes.js'

// Tapered, swept fibres. The normal belongs to the coat rather than the
// ribbon face, so a change of view never makes the silhouette sparkle.
export function strands(rng,detail){
  const position=[],normal=[],part=[],yieldAt=[],index=[]
  function tuft(x,y,z,nx,ny,nz,length,id){
    const i=part.length,a=rng.next()*Math.PI*2
    const width=rng.range(.003,.0088)*detail.pick(1,1.33,1.69)
    const dx=Math.cos(a)*width,dy=Math.sin(a)*width,dz=rng.range(-width,width)
    const drift=rng.range(.16,.76),toss=rng.range(-.25,.25)
    const u=nx-.32*drift,v=ny+.2,w=nz+toss
    const l=length*rng.range(.52,1.18),tag=id+.39*rng.next()
    position.push(x-dx,y-dy,z-dz,x+dx,y+dy,z+dz)
    const xx=x+u*l*.52,yy=y+v*l*.52,zz=z+w*l*.52
    position.push(xx-dx*.61,yy-dy*.61,zz-dz*.61,xx+dx*.61,yy+dy*.61,zz+dz*.61)
    position.push(x+(u-.61*drift)*l,y+(v-.112)*l,z+w*l)
    for(let k=0;k<5;k++){
      part.push(tag)
      yieldAt.push(k<2?0:k<4?.27:1)
      normal.push(nx+.15*toss,ny,nz)
    }
    index.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4)
  }
  const finish=()=>buildGeometry({position:[position,3],normal:[normal,3],part:[part,1],yieldAt:[yieldAt,1]},index)
  return {tuft,finish}
}
