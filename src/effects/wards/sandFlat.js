import {stroke} from './flatProjectile.js'

const {cos,sin,floor,min,PI}=Math
function fill(ctx,color,opacity,solid=false){
  if(solid)ctx.globalCompositeOperation='source-over'
  ctx.fillStyle=color
  ctx.globalAlpha=min(1,opacity)
  ctx.fill()
  if(solid)ctx.globalCompositeOperation='lighter'
}

function line(ctx,X,Y,k,w){
  ctx.beginPath()
  ctx.moveTo(X[k],Y[k])
  for(let i=1;i<=w;i++)ctx.lineTo(X[k+i],Y[k+i])
}

// Use actual projected rows for the front dune. The perimeter alone
// has no relief because the whole patch meets the ground there.
function dune(ctx,{X,Y,random},p,f,alpha){
  const {base,h,row,w}=p
  for(let j=floor(h*.4);j<h;j+=2){
    const first=base+j*row,last=first+w
    line(ctx,X,Y,first,w)
    stroke(ctx,f.tint,alpha*(.23+.14*sin(j-f.turn*2)),.032)
    ctx.lineTo(X[last],Y[p.end-1])
    ctx.lineTo(X[first],Y[p.end-row])
    ctx.closePath()
    fill(ctx,'#472918',alpha*.57,true)
    fill(ctx,f.ink,alpha*(.06+.055*cos(j*.4)),false)
  }
  ctx.beginPath()
  for(let i=0;i<f.density;i++){
    const u=random[i],k=random[i+127],a=f.phase*3+u,t=a-floor(a)
    const v=floor(h*(.5+.3*k)),n=base+v*row+floor(w*random[i+248])
    const x=X[n]+(.44+u)*t+.06*f.wx,y=Y[n]+(.22+.39*k)*sin(PI*t)
    ctx.moveTo(x,y)
    ctx.lineTo(x+.038*sin(PI*t),y)
  }
  stroke(ctx,f.flare,alpha*.67,.019)
}

function flow(ctx,{X,Y,random},{base,row,w,h,key,act,y},f,alpha){
  const amount=act===21?f.density:floor(f.density*.68)
  ctx.beginPath()
  for(let i=0;i<amount;i++){
    const u=random[i],k=random[i+127]
    const a=key+u+f.phase*(3+floor(3*k)),t=a-floor(a)
    const down=act===23?t*(.23+.77*t):y>2.61?1-t:t
    const n=down*h,j=floor(n),d=n-j
    const idx=base+j*row+floor(w*k),next=j===h?idx:idx+row
    const x=X[idx]+d*(X[next]-X[idx]),v=Y[idx]+d*(Y[next]-Y[idx])
    ctx.moveTo(x,v)
    ctx.lineTo(x,v-(.043+.078*u)*sin(t*PI))
  }
  stroke(ctx,f.flare,alpha*.73,.018)
}

export function paintSand(ctx,cache,p,f,flash){
  const {X,Y}=cache
  const {base,row,h,w,edge,key,strength,act}=p
  const alpha=p.alpha*f.alpha*strength
  const pulse=(.5+.5*cos(f.cycle*3-p.radius*3.8))**5
  if(act===19)return dune(ctx,cache,p,f,alpha)
  if(act===20&&strength===1){
    const rowIndex=floor(h/2)
    for(const j of [rowIndex,rowIndex-1,1]){
      line(ctx,X,Y,base+j*row,w)
      ctx.closePath()
      if(j===rowIndex)fill(ctx,'#22150e',alpha,true)
      stroke(ctx,f.tint,alpha*.46,.113)
      stroke(ctx,f.flare,alpha*(.71+.28*flash),.032)
    }
    return
  }
  ctx.beginPath()
  ctx.moveTo(X[edge[0]],Y[edge[0]])
  for(let j=1;j<edge.length;j++)ctx.lineTo(X[edge[j]],Y[edge[j]])
  ctx.closePath()
  if(act===18||act===20){
    fill(ctx,'#331b0f',alpha*.96,true)
    fill(ctx,f.ink,alpha*(.076+.067*key+.23*flash))
    stroke(ctx,f.tint,alpha*(.33+.21*flash),.027)
    ctx.beginPath()
    for(let j=1;j<h;j++){
      const left=edge[j],right=edge[edge.length-j-1]
      const u=.47+.117*sin(key*31+j*1.63)
      const x=X[left]+u*(X[right]-X[left]),y=Y[left]+u*(Y[right]-Y[left])
      if(j===1)ctx.moveTo(x,y)
      else ctx.lineTo(x,y)
    }
    stroke(ctx,f.flare,alpha*(.089+.64*pulse+.91*flash),.022)
    line(ctx,X,Y,base+row*(h-1),w)
    stroke(ctx,f.tint,alpha*(.18+.26*pulse),.032)
  }else if(act===22){
    fill(ctx,f.tint,alpha*(.33+.32*pulse))
    stroke(ctx,f.flare,alpha*(.54+.46*flash),.022)
  }else{
    fill(ctx,f.ink,alpha*(.14+.16*flash))
    stroke(ctx,f.tint,alpha*(act===23?.27:.51),.031)
    flow(ctx,cache,p,f,alpha)
  }
}
