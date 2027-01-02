// Spend extra rings on the large luminous core. Faint distant sparks
// share the cheaper six-vertex silhouette. Both use a closed surface.
const halo=[],order=[]
for(let ring=0;ring<3;ring++){
  const radius=ring===1?.83:.25
  const depth=ring===1?0:ring===0?.34:-.34
  const opacity=ring===1?.006:.5
  for(let i=0;i<10;i++){
    const a=2*Math.PI*i/10
    halo.push([Math.cos(a)*radius,Math.sin(a)*radius,depth,opacity])
    const j=i+ring*10,k=(i+1)%10+ring*10
    if(!ring)order.push(30,j,k)
    if(ring===2)order.push(31,k,j)
    else order.push(j,j+10,k,k,j+10,k+10)
  }
}
halo.push([0,0,.4,1],[0,0,-.4,1])

export const core={indices:order,vertices:halo}

// A concentrated flash has a much smaller hot centre than the halo it
// illuminates. Keep a solid interior and taper alternating rays into space.
export const corona={indices:order,vertices:halo.map(([x,y,z,opacity],i)=>{
  const radius=i>=10&&i<20?(i%2?.24:.97):.38
  return [x*radius,y*radius,z*.48,opacity*(i<30?.66:1)]
})}
export const spark={vertices:[[0,-.62,0,.08],[.62,0,0,.08],[0,.62,0,.08],[-.62,0,0,.08],[0,0,.49,1],[0,0,-.49,1]],
  indices:[0,1,4,1,2,4,2,3,4,3,0,4,1,0,5,2,1,5,3,2,5,0,3,5]}
