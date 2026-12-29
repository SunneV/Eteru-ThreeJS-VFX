import {ClampToEdgeWrapping,DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat} from 'three'

// Whole signs, drawn with a pen in a square from -1 to 1 and kept as the
// distance to the pen: an engraving of any depth and a glow of any width come
// from the same picture. Eight signs of fire, eight of the storm, and for the
// small bands of writing sixteen that the seed makes up.
const arc=(x,y,r,from,to,squash=1,n=12)=>Array.from({length:n+1},(_,i)=>{const a=(from+(to-from)*i/n)*Math.PI/180;return [x+Math.cos(a)*r,y+Math.sin(a)*r*squash]})
const curve=(...p)=>{
  const out=[]
  for(let i=0;i<p.length-1;i++){
    const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)]
    for(let k=0;k<6;k++){const u=k/6;out.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*u+(2*a[j]-5*b[j]+4*c[j]-d[j])*u*u+(3*b[j]-a[j]-3*c[j]+d[j])*u*u*u)))}
  }
  return [...out,p.at(-1)]
}
const fire=[
  // The sun over the horizon, with hands for rays.
  [arc(0,.25,.42,0,360,1,20),arc(0,.25,.1,0,360),[[-.85,-.45],[.85,-.45]],...[-.6,-.3,0,.3,.6].map(x=>[[x*.55,-.28+Math.abs(x)*.12],[x,-.82]]),[[-.62,.72],[-.42,.56]],[[.62,.72],[.42,.56]]],
  // The eye.
  [curve([-.85,.1],[-.4,.45],[.15,.48],[.8,.12]),curve([-.85,.1],[-.3,-.15],[.25,-.15],[.8,.12]),arc(0,.15,.19,0,360),curve([-.9,.42],[-.35,.78],[.3,.8],[.86,.44]),curve([-.02,-.14],[-.05,-.5],[-.12,-.86]),curve([.3,-.12],[.42,-.62],[.76,-.74],[.8,-.48],[.6,-.44])],
  // The flame of three tongues.
  [curve([-.55,-.75],[-.8,-.2],[-.5,.2],[-.55,.6],[-.2,.25],[-.12,-.1]),curve([-.12,-.1],[-.2,.45],[.1,.9],[.2,.4],[.12,.05]),curve([.12,.05],[.4,.35],[.55,.65],[.62,.1],[.72,-.3],[.5,-.75]),curve([-.55,-.75],[0,-.9],[.5,-.75]),curve([-.1,-.7],[-.24,-.4],[0,-.08],[.2,-.42],[.1,-.7])],
  // The bird that rises.
  [curve([-.12,.55],[.12,.72],[.26,.52],[.5,.44]),curve([-.12,.55],[-.28,.2],[-.16,-.2],[.12,-.42],[.3,-.1],[.22,.4],[.26,.52]),curve([-.2,.3],[-.62,.62],[-.92,.4]),curve([-.24,.08],[-.66,.24],[-.9,.0]),curve([-.2,-.16],[-.6,-.12],[-.78,-.38]),[[-.02,-.38],[-.2,-.86]],[[.14,-.42],[.06,-.86]],curve([-.36,-.86],[.02,-.84],[.42,-.86])],
  // Life.
  [curve([0,.05],[-.36,.4],[-.3,.82],[0,.94],[.3,.82],[.36,.4],[0,.05]),[[0,.05],[0,-.9]],[[-.62,-.02],[.62,-.02]],[[-.62,-.16],[-.62,.12]],[[.62,-.16],[.62,.12]],[[-.26,-.9],[.26,-.9]]],
  // The feather.
  [curve([.1,-.92],[-.02,-.3],[.0,.4],[.2,.92]),curve([-.02,-.42],[-.46,-.05],[-.42,.55],[.2,.92]),curve([0,-.42],[.38,-.1],[.46,.5],[.2,.92]),...[-.2,.05,.3,.55].map(y=>[[.01+y*.05,y],[-.34+Math.max(0,y-.3)*.6,y+.22]]),...[-.1,.18,.45].map(y=>[[.02+y*.08,y],[.36-Math.max(0,y-.2)*.2,y+.2]])],
  // The bowl that burns.
  [curve([-.75,-.02],[-.5,-.46],[0,-.56],[.5,-.46],[.75,-.02]),[[-.88,-.02],[.88,-.02]],[[0,-.56],[0,-.8]],[[-.36,-.86],[.36,-.86]],curve([-.4,.1],[-.52,.42],[-.2,.62],[-.22,.92],[.1,.62],[.06,.3]),curve([.06,.3],[.3,.5],[.42,.72],[.52,.34],[.36,.1])],
  // The road between two mountains.
  [curve([-.92,-.62],[-.6,.05],[-.3,.12],[0,-.5],[.3,.12],[.6,.05],[.92,-.62]),[[-.92,-.62],[.92,-.62]],arc(0,.38,.26,0,360,1,16),[[-.72,-.82],[.72,-.82]],[[0,.72],[0,.94]],[[-.36,.6],[-.52,.76]],[[.36,.6],[.52,.76]]]
]
const storm=[
  // The bolt.
  [[[.3,.94],[-.42,.08],[.06,.1],[-.3,-.92],[.52,.22],[.04,.2],[.3,.94]],[[-.8,.62],[-.42,.62]],[[-.88,.3],[-.62,.3]],[[.56,-.42],[.88,-.42]],[[.42,-.72],[.8,-.72]]],
  // The eye of the storm.
  [curve([.02,.0],[.16,.14],[.02,.28],[-.2,.18],[-.26,-.1],[-.04,-.34],[.32,-.3],[.5,.04],[.36,.46],[-.06,.62],[-.52,.44],[-.7,-.02],[-.52,-.52],[0,-.8],[.58,-.68],[.92,-.3]),[[.66,.5],[.92,.78]],[[-.66,.7],[-.9,.92]]],
  // The wyrm.
  [curve([-.82,-.72],[-.3,-.86],[.36,-.66],[.42,-.24],[0,-.06],[-.4,.14],[-.36,.52],[.02,.64],[.4,.5]),[[.4,.5],[.86,.38],[.44,.24]],[[.12,.66],[-.06,.94]],[[.32,.58],[.26,.9]],[[-.34,.32],[-.84,.62],[-.74,.18],[-.92,-.06],[-.4,.06]]],
  // The claw.
  [[[-.62,.9],[-.36,.1],[-.46,-.62]],[[-.12,.96],[0,.1],[-.08,-.82]],[[.4,.9],[.36,.1],[.3,-.62]],[[-.5,.12],[.72,.12]],[[.72,.12],[.86,-.34]],[[-.46,-.62],[-.62,-.44]],[[-.08,-.82],[-.24,-.62]],[[.3,-.62],[.14,-.44]]],
  // Three waves.
  [...[.52,0,-.52].map(y=>[[-.88,y-.14],[-.52,y+.2],[-.2,y-.14],[.14,y+.2],[.46,y-.14],[.84,y+.2]]),[[0,.76],[0,.94]],[[0,-.76],[0,-.94]]],
  // The wing.
  [[[-.7,-.78],[-.5,.2],[-.12,.88]],[[-.12,.88],[.9,.42]],[[-.12,.88],[.66,-.24]],[[-.12,.88],[.16,-.72]],[[.9,.42],[.6,.2],[.66,-.24],[.34,-.28],[.16,-.72],[-.2,-.48],[-.7,-.78]]],
  // The rune of the anvil.
  [[[-.64,.8],[0,.2],[.64,.8]],[[-.64,-.8],[0,-.2],[.64,-.8]],[[-.86,.2],[-.34,0],[-.86,-.2]],[[.86,.2],[.34,0],[.86,-.2]],[[0,.2],[-.22,0],[0,-.2],[.22,0],[0,.2]]],
  // The mast that draws it down.
  [[[0,.94],[0,-.9]],[[-.52,.62],[0,.3],[.52,.62]],[[-.68,.26],[0,-.1],[.68,.26]],[[-.4,-.9],[.4,-.9]],[[-.62,-.5],[-.3,-.5],[-.42,-.26]],[[.62,-.5],[.3,-.5],[.42,-.26]]]
]
// Small letters: strokes between the points of a grid of three by four.
const letter=(roll,curved)=>{
  const at=()=>[roll.int(-1,1)*.52,roll.int(0,3)*.5-.75],n=roll.int(2,3),lines=[]
  for(let i=0;i<n;i++){
    const a=at();let b=at()
    if(a[0]===b[0]&&a[1]===b[1])b=[-a[0]||.52,a[1]*-1]
    lines.push(curved&&roll.chance(.55)?curve(a,[(a[0]+b[0])/2+(b[1]-a[1])*.35,(a[1]+b[1])/2-(b[0]-a[0])*.35],b):[a,b])
  }
  if(roll.chance(.4))lines.push(arc(roll.range(-.3,.3),roll.sign()*.5,.16,0,360,1,8))
  return lines
}
export const COLUMNS=8,ROWS=4
// Rows of the picture from below: fire, storm, letters of fire, of the storm.
export function glyphAtlas(roll,detail){
  const cell=detail.pick(112,72,40),W=cell*COLUMNS,H=cell*ROWS,data=new Uint8Array(W*H)
  const signs=[...fire,...storm,...Array.from({length:8},()=>letter(roll,true)),...Array.from({length:8},()=>letter(roll,false))]
  signs.forEach((lines,s)=>{
    const x0=s%COLUMNS*cell,y0=Math.floor(s/COLUMNS)*cell
    const parts=lines.flatMap(l=>l.slice(1).map((b,i)=>{const [ax,ay]=l[i],dx=b[0]-ax,dy=b[1]-ay;return [ax,ay,dx,dy,1/(dx*dx+dy*dy||1e-9)]}))
    const near=new Float64Array(cell*cell).fill(9),first=x=>Math.max(0,Math.floor((x/1.16+1)/2*cell-.5)),last=x=>Math.min(cell-1,Math.ceil((x/1.16+1)/2*cell-.5))
    // A stroke of the pen reaches half a unit far and no further.
    for(const [ax,ay,dx,dy,l] of parts){
      const i0=first(Math.min(ax,ax+dx)-.5),i1=last(Math.max(ax,ax+dx)+.5),j0=first(Math.min(ay,ay+dy)-.5),j1=last(Math.max(ay,ay+dy)+.5)
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        const x=((i+.5)/cell*2-1)*1.16-ax,y=((j+.5)/cell*2-1)*1.16-ay,u=Math.min(1,Math.max(0,(x*dx+y*dy)*l)),p=x-dx*u,q=y-dy*u,d=p*p+q*q
        if(d<near[j*cell+i])near[j*cell+i]=d
      }
    }
    for(let j=0;j<cell;j++)for(let i=0;i<cell;i++)data[(y0+j)*W+x0+i]=Math.max(0,1-Math.sqrt(near[j*cell+i])/.5)*255
  })
  const map=new DataTexture(data,W,H,RedFormat)
  map.wrapS=map.wrapT=ClampToEdgeWrapping
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.generateMipmaps=true
  map.anisotropy=8;map.unpackAlignment=1;map.needsUpdate=true
  return map
}
// 1 on the pen, 0 half a unit beside it. q: -1 to 1, id: which sign.
export const glyphGLSL=`
uniform sampler2D uSigns;
float signAt(vec2 q,float id,vec2 gx,vec2 gy){
  vec2 k=clamp(q/1.16*.5+.5,.02,.98),c=vec2(mod(id,${COLUMNS}.),floor(id/${COLUMNS}.)),n=vec2(${COLUMNS}.,${ROWS}.);
  return max(abs(q.x),abs(q.y))>1.14?0.:textureGrad(uSigns,(c+k)/n,gx/1.16*.5/n,gy/1.16*.5/n).x;
}
`
