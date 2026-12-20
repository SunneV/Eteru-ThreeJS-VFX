// A mini keeps the original animation but isolates one material or motion
// and stretches only its active interval across the editable track.
export const media=['plasma','mist','flame','shell']
export const labels={
  plasma:'Glow',mist:'Vapour',flame:'Flame',shell:'Wave shell',ring:'Rings',
  line:'Light trails',crystal:'Facets',rock:'Fragments',orb:'Beads',box:'Tiles',cone:'Spikes'
}

export function isolate(frame,key){
  const keep=media.indexOf(key)
  const noop=()=>{}
  const mini=Object.create(frame)
  mini.fog=(x,y,z,rx,ry,rz,c,a,mode=0,ax,ay,az)=>{
    if(mode===keep)frame.fog(x,y,z,rx,ry,rz,c,a,mode,ax,ay,az)
  }
  mini.ring=key==='ring'?frame.ring:noop
  mini.line=(x,y,z,X,Y,Z,r,c,a)=>{
    if(key==='line')frame.line(x,y,z,X,Y,Z,r,c,a)
  }
  mini.gem=(x,y,z,rx,ry,rz,c,a,ax,ay,az,shape='crystal')=>{
    if(key===shape)frame.gem(x,y,z,rx,ry,rz,c,a,ax,ay,az,shape)
  }
  return mini
}
