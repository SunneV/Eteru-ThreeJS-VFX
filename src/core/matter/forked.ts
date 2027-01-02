// Lightning, roots and vessels grow in the same way: a trunk of straight pieces
// that forks, and every fork is thinner than what it came from.
// `draw(ax,ay,bx,by,width,way)` gets each straight piece, `way` runs from 0 at
// the root to 1 at the far end.
export function forked({from,to,random,draw,width=1,rough=.16,forks=5,depth=3,steps=5,spread=.62}){
  const grow=(a,b,wide,start,level)=>{
    const far=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(far<1e-6)return
    let line=[a,b],bend=rough*far
    for(let i=0;i<Math.max(2,steps-level);i++){
      const next=[line[0]]
      for(let j=1;j<line.length;j++){
        const p=line[j-1],q=line[j],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,o=(random()-.5)*2*bend,u=.35+.3*random()
        next.push([p[0]+(q[0]-p[0])*u-(q[1]-p[1])/l*o,p[1]+(q[1]-p[1])*u+(q[0]-p[0])/l*o],q)
      }
      line=next;bend*=.52
    }
    const n=line.length-1,whole=(1-start)
    for(let i=0;i<n;i++)draw(...line[i],...line[i+1],wide*(1-.72*i/n),start+whole*i/n)
    if(level>=depth)return
    const count=Math.max(1,Math.round(forks*(level?.6:1)))
    for(let f=0;f<count;f++){
      const u=.10+.74*(f+random())/count,i=Math.min(n-1,Math.floor(u*n)),p=line[i],turn=(f%2?1:-1)*spread*(.5+.8*random()),long=far*(1-u)*(.45+.45*random())+far*.06
      const dx=(b[0]-a[0])/far,dy=(b[1]-a[1])/far,c=Math.cos(turn),s=Math.sin(turn)
      grow(p,[p[0]+(dx*c-dy*s)*long,p[1]+(dx*s+dy*c)*long],wide*(1-.6*u)*.58,start+whole*u,level+1)
    }
  }
  grow(from,to,width,0,0)
}
