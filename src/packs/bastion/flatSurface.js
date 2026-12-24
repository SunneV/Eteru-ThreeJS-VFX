import {point,profiles} from './surfaces.js'

// Only the current surface is retained. The rest coordinates and projection
// buffers are reused when playing, scrubbing or changing the finish.
let cache

function surface(variant,low){
  if(cache?.variant===variant&&cache.low===low)return cache
  const {count:n,closed,flatColumns}=profiles[variant],step=(low?.64:1)/Math.sqrt(n)
  const w=Math.max(4,Math.ceil(flatColumns??40*step))
  const h=Math.max(4,Math.ceil((closed?13:24)*step+3))
  const stride=(w+1)*(h+1),count=stride*n,p=new Float32Array(count*3)
  for(let i=0,k=0;i<n;i++)for(let y=0;y<=h;y++)for(let x=0;x<=w;x++,k+=3){
    const pos=point(variant,x/w,y/h,i)
    p[k]=pos[0];p[k+1]=pos[1];p[k+2]=pos[2]
  }
  return cache={variant,low,n,w,h,stride,p,X:new Float32Array(count),Y:new Float32Array(count),
    side:new Int8Array(count),runs:[],edges:[],ready:false,
    alongWave:new Float64Array(61),crossWave:new Float64Array(61)}
}

export function nearSurface(s,x,y){
  if(cache?.variant!==s.variant)return
  const {p,X,Y}=cache
  let nearest=.62**2,index=-1
  for(let i=0;i<X.length;i++){
    const d=(X[i]-x)**2+(Y[i]-y)**2
    if(d>=nearest)continue
    nearest=d
    index=3*i
  }
  if(index>=0)return [p[index]/2,(p[index+1]-2.73)/2]
}

// Most effects move the fill over a rigid shell. Only separated panels
// change either the projection or the winding of the silhouette. Wings move:
// `carry` takes a resting point to its place of this moment.
export function projectSurface(variant,low,split,damage,seed,hash,carry){
  const grid=surface(variant,low)
  if(!carry&&grid.ready&&grid.split===split&&(!split||grid.damage===damage&&grid.seed===seed))return grid
  const {n,w,h,stride,p,X,Y,side}=grid,row=w+1
  grid.runs.length=grid.edges.length=0
  for(let i=0;i<n;i++){
    const scale=split?(.21+hash(i)*.32)*damage*damage:0
    const displacement=split?Math.sin(i*53)*damage:0
    for(let k=i*stride,end=k+stride;k<end;k++){
      let x=p[k*3],y=p[k*3+1],depth=p[k*3+2]+displacement
      if(carry)[x,y,depth]=carry(x,y,depth)
      X[k]=x+.095*depth+x*scale
      Y[k]=y-.159*depth+(y-2.73)*scale
    }
    for(let j=1;j<=h;j++){
      const start=i*stride+j*row
      for(let k=start+1;k<=start+w;k++){
        const m=k-row-1,r=k-row,q=k-1
        side[k]=(X[r]-X[m])*(Y[q]-Y[m])>(X[q]-X[m])*(Y[r]-Y[m])?1:-1
      }
      recordRow(grid,start,j)
    }
  }
  grid.ready=!carry;grid.split=split;grid.damage=damage;grid.seed=seed
  return grid
}

// Merge adjacent cells of equal winding. Cache the run endpoints and the
// exposed edges in their original path order, including holes and seams.
function recordRow({variant,w,h,side,runs,edges},start,j){
  const row=w+1,end=start+w,{wrap,closed}=profiles[variant]
  for(let k=start;k<end;){
    const begin=k,sign=side[++k]
    while(k<end&&side[k+1]===sign)k++
    runs.push(sign>0?begin:k,sign>0?k:begin,sign)
  }
  for(let k=start+1;k<=end;k++){
    if(k===start+1?!wrap||side[k]!==side[k+w-1]:side[k]!==side[k-1])edges.push(k-1,k-row-1)
    if(j===1?closed:side[k]!==side[k-row])edges.push(k-row,k-row-1)
    if(k===end&&!wrap)edges.push(k,k-row)
    if(j===h&&closed)edges.push(k,k-1)
  }
}

export function silhouette(ctx,{runs,X,Y,w}){
  const row=w+1
  ctx.beginPath()
  for(let i=0;i<runs.length;i+=3){
    const a=runs[i],b=runs[i+1],sign=runs[i+2]
    ctx.moveTo(X[a-row],Y[a-row])
    for(let l=a+sign;l!==b+sign;l+=sign)ctx.lineTo(X[l-row],Y[l-row])
    for(let l=b;l!==a-sign;l-=sign)ctx.lineTo(X[l],Y[l])
    ctx.closePath()
  }
}

export function outline(ctx,{edges,X,Y}){
  ctx.beginPath()
  for(let i=0;i<edges.length;i+=2){
    const a=edges[i],b=edges[i+1]
    ctx.moveTo(X[a],Y[a]);ctx.lineTo(X[b],Y[b])
  }
}
