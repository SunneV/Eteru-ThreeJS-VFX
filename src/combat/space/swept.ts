import {sleeve} from './forms.js'

// Smooth, static castings use the same transported frames as the organic
// sleeves, without allocating per-vertex motion and vein attributes.
const pi=Math.PI
const chine=(u,k)=>Math.sign(u)*Math.abs(u)**k
function section(n,roundness,arc){
  const [start,end,wall]=arc??[0,2*pi]
  const at=(i,r)=>{
    const a=start+i*(end-start)/n
    return [r*chine(Math.sin(a),roundness),r*chine(Math.cos(a),roundness)]
  }
  const rim:number[][] & {hollow?:boolean}=Array.from({length:n},(_,i)=>at(i,1))
  if(arc){
    rim.push(at(n,1))
    for(let i=n-1;i>0;i--)rim.push(at(i,1-wall))
    rim.hollow=true
  }
  return rim
}

// Rows are [x,y,z,halfHeight,halfSpan]. A partial arc makes an actual
// skin with a return on its underside, not a transparent decal.
export function sweep(batch,color,rows,{sides=10,steps=1,roundness=1,arc,up}:{sides?:number,steps?:number,roundness?:number,arc?:number[],up?:number[]}={}){
  const rim=section(sides,roundness,arc)
  const {faces,normals}=sleeve({rim,steps,up},rows)
  const corners=[]
  for(const [a,b,c] of faces)corners.push(a,b,c)
  batch.facets(color,corners,normals)
}

export const pair=[-1,1]
export function yard(d,small){
  function body(color,rows,n=10,steps=1,roundness=1,up?){
    sweep(d,color,rows,{sides:small?Math.max(5,Math.round(n*.65)):n,steps:small?1:steps,roundness,up})
  }
  function line(color,rows,n=5,steps=1){
    sweep(d.lights,color,rows,{sides:small?4:n,steps:small?1:steps})
  }
  function jet(x,y,z,r){
    d.nozzle(x,y,z,r,()=>{
      body('#141e28',[[x,y,z,r,r],[x+.48*r,y,z,1.18*r,1.18*r],[x+2.03*r,y,z,r,r]],10)
      if(!small)body('#45515a',[[x+.21*r,y,z,1.15*r,1.15*r],[x+.43*r,y,z,1.22*r,1.22*r]],10)
    })
  }
  // Streamlined boots spread the load along the hull. The top of the
  // race stays at the authored pivot, including on an inverted deck.
  function seat(x,y,z,r,sign=1){
    const h=depth=>y-sign*depth
    const l=Math.max(.405,r*1.41)
    const foot=[x-l,h(.212),z,.034,r*.147],nose=[x+l*.86,h(.206),z,.027,r*.126]
    const belly=small?[[x,h(.141),z,.149,r]]:[
      [x-.31*l,h(.151),z,.126,r*.92],[x+.107*l,h(.149),z,.136,r]
    ]
    sweep(d,'#384a58',[foot,...belly,nose],{sides:small?4:6,roundness:.79})
    if(!small)sweep(d,'#202e3a',[[x,h(.084),z,r*.974,r*.846],[x,y,z,r*.67,r*.66]],
      {sides:6,up:[1,0,0]})
  }
  return {body,jet,line,seat}
}
