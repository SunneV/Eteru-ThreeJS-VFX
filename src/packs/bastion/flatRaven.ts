import {pulsePattern} from './pulse.js'

// Each feather follows the same curved samples as its WebGL counterpart.
// Paint the long primaries first, then layer the coverts and short mantle.
export function ravenLayer({ctx,s,grid,hash,phase,mid,tip,ink,alpha,stroke}){
  const {w,h,n,stride,X,Y}=grid,row=w+1,shaft=w/2
  const [turns,offset]=pulsePattern(s)
  const line=k=>ctx.lineTo(X[k],Y[k])
  const move=k=>ctx.moveTo(X[k],Y[k])
  ctx.globalCompositeOperation='source-over'
  for(let i=0;i<n;i++){
    const rank=i%(n/2),base=i*stride
    const light=offset+rank*.027+hash(rank)*.058-Math.abs(turns)*phase
    ctx.beginPath()
    move(base)
    for(let j=1;j<=h;j++)line(base+j*row)
    for(let j=h;j>=0;j--)line(base+j*row+w)
    ctx.closePath()
    ctx.fillStyle=ink
    ctx.globalAlpha=alpha*.94
    ctx.fill()
    const rim=(.5+.5*Math.cos(light*6.283185))**5
    stroke(mid,.44+rim*.45,.022)
    ctx.beginPath()
    move(base+shaft)
    for(let j=1;j<=h;j++)line(base+j*row+shaft)
    stroke(mid,.58,.021)
    for(let j=1;j<h;j++){
      const k=base+j*row
      const lit=(.5+.5*Math.cos((light+j/h*.75)*6.283185))**8
      ctx.beginPath()
      move(k+row);line(k+shaft);line(k+row+w)
      stroke(mid,.19+lit*.37,.026)
      if(lit<.14)continue
      ctx.beginPath()
      move(k+shaft);line(k+row+shaft)
      move(k);line(k+row)
      move(k+w);line(k+w+row)
      stroke(tip,.87*lit,.023)
    }
  }
  ctx.globalCompositeOperation='lighter'
}
