import * as T from 'three'

// Coordinates use cloth UVs, measured up from the hem. All stages share
// one emissive map, including the zero stage before the first upgrade.
const size=128
const badges={
  knight:[[64,85,78,80,74,62,64,51,54,62,50,80,64,85],[57,74,71,74],[64,78,64,62]],
  mage:[[64,87,77,69,64,51,51,69,64,87],[64,75,68,69,64,63,60,69,64,75]],
  ranger:[[64,86,78,66,64,72,50,66,64,86],[64,72,64,50],[55,60,64,55,73,60]],
  weaver:[[64,87,68,72,81,69,68,65,64,50,60,65,47,69,60,72,64,87]],
  shinobi:[[65,85,69,71,79,74,68,65,72,52,61,64,49,59,58,70,53,80,65,75,65,85]],
  caller:[[68,86,52,67,64,67,58,50,78,73,65,73,68,86]],
  binder:[[48,76,59,66,69,73,79,64],[49,67,58,58,68,65,78,56],[63,85,63,76]],
  duelist:[[70,87,54,76,55,61,69,52,75,57,65,63,63,75,70,87],[73,80,73,69],[68,74,78,74]],
  titan:[[52,81,77,81,77,70,52,70,52,81],[64,69,64,51],[57,54,70,54]],
  warden:[[64,82,75,69,64,56,53,69,64,82],[64,77,64,62],[57,69,71,69],[48,79,52,75],[80,79,76,75]],
  breaker:[[51,82,64,54,77,82],[64,87,64,49],[48,66,79,66]],
  beekeeper:[[64,86,78,77,78,61,64,52,50,61,50,77,64,86],[64,74,69,68,64,63,59,68,64,74]],
  regent:[[49,80,58,69,64,86,70,69,79,80,74,60,54,60,49,80],[58,54,70,54]],
  phantom:[[53,83,74,69,53,53],[51,70,79,70],[74,76,80,70,74,64]],
  witch:[[ 49,80,58,74,70,74,79,80,76,67,64,58,52,67,49,80],[64,70,64,65]]
}
const paths=[
  [[64,59,64,32],[50,44,64,28,78,44],[64,100,64,91]],
  [[42,76,29,77,49,59],[35,54,49,47,56,54],[55,90,44,99,44,85,50,78]],
  [[37,62,38,53,43,43,54,37],[59,21,29,39,23,59],[33,86,42,85,31,96,33,86]],
  [[18,89,18,40,44,24],[63,115,52,104,62,96],[27,64,42,67,53,81]]
]
function stroke(data,x,y,toX,toY){
  const dx=toX-x,dy=toY-y
  const steps=Math.ceil(Math.hypot(dx,dy)*1.25)
  for(let i=0;i<=steps;i++){
    const u=x+dx*i/steps,v=y+dy*i/steps
    for(let b=Math.floor(v)-3;b<=v+3;b++){
      for(let a=Math.floor(u)-3;a<=u+3;a++){
        const d2=(a-u)**2+(b-v)**2
        const value=Math.min(255,510/(1+d2*d2*.61))
        const j=(b*size+a)*4
        if(value>data[j])data[j]=data[j+1]=data[j+2]=value
      }
    }
  }
}

export function createRunes(cape,light,id){
  const data=new Uint8Array(size*size*4)
  const texture=new T.DataTexture(data,size,size,T.RGBAFormat)
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  const outer=cape.group.children[0].material
  outer.emissiveMap=texture
  outer.emissive.set(light)
  let current=-1
  function setPower(power){
    const rank=Math.min(paths.length+1,Math.ceil(power*(paths.length+1)))
    if(rank===current)return
    data.fill(0)
    for(let n=0;n<rank;n++){
      for(const path of n===0?badges[id]:paths[n-1]){
        for(let i=2;i<path.length;i+=2){
          const x=path[i-2],y=path[i-1],toX=path[i],toY=path[i+1]
          stroke(data,x,y,toX,toY)
          if(n>0)stroke(data,size-x,y,size-toX,toY)
        }
      }
    }
    current=rank
    texture.needsUpdate=true
  }
  return {material:outer,setPower,dispose:()=>texture.dispose()}
}
