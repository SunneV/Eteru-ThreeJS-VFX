// Two light statistics per instance. Broad fields also retain one spatial pose.
export function lightTrack(count,field=false){
  const centers=field?new Float32Array(count*3):null
  const pose=field?new Float32Array(count*3):null
  const integrated=new Float32Array(count),peak=new Float32Array(count)
  let active=0,live=0,high=0,frames=0
  function begin(){active=0;pose?.fill(NaN)}
  function add(i,extent,energy,x,y,z){
    if(!(extent>1e-5&&energy>.003&&Number.isFinite(energy+extent)))return
    const light=Math.min(8,energy)
    peak[i]=Math.max(peak[i],light)
    if(pose){pose[3*i]=x;pose[3*i+1]=y;pose[3*i+2]=z}
    integrated[i]+=light
    active++
  }
  function finish(){
    if(centers&&active>high)centers.set(pose)
    live+=active;high=Math.max(high,active);frames++
  }
  function profile(){
    const ids=[]
    for(let i=0;i<count;i++)if(integrated[i]>0)ids.push(i)
    return {ids,integrated,peak,live,high,frames,centers}
  }
  return {begin,add,finish,profile}
}
