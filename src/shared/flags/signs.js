import {burning,isBlack,starsOf,WHITE} from './countries.js'

// What a flag needs beside its fields of colour: signs that are placed spark
// by spark, and the order in which its parts come together.

// Korea: four signs of three black bars around the middle, each square to its
// diagonal. Black is the night itself, so only the white between the bars is
// drawn: two lines, and a few sparks in every broken bar. The gaps are a
// little wider than the law draws them, or a spark would not fit in.
const BAR=.040,GAP=.036,SPAN=.27,DEEP=3*BAR+2*GAP
// Across, up, and which bars are broken, counted from the middle outwards.
const signs=[[-1,1,[0,0,0]],[1,1,[1,0,1]],[-1,-1,[0,1,0]],[1,-1,[1,1,1]]].map(([x,y,broken])=>{
  const a=Math.atan2(y,x*1.5),out=[Math.cos(a),Math.sin(a)]
  return {out,along:[-out[1],out[0]],middle:out.map(c=>c*.468),broken}
})
// A line of white runs around each sign, for black is only seen against light.
const RIM=.014,stepOf=many=>Math.sqrt(1.5/many)*.80
const barsOf=many=>{
  const step=stepOf(many),row=Math.max(5,Math.round(SPAN/step)),two=many>1500?[-.0115,.0115]:[0]
  const wide=SPAN/2+RIM,high=DEEP/2+RIM,cols=Math.round(2*wide/step),ends=Math.round(2*high/step)
  return signs.flatMap(({out,along,middle,broken})=>{
    const put=(l,d,room)=>[.5+(middle[0]+along[0]*l+out[0]*d)/1.5,.5+middle[1]+along[1]*l+out[1]*d,0,room]
    const lines=[-1,1].flatMap(side=>Array.from({length:row},(_,i)=>put(((i+.5)/row-.5)*SPAN,side*(BAR+GAP)/2,step)))
    const rim=[-1,1].flatMap(s=>[...Array.from({length:cols},(_,i)=>put((i/cols*2-1)*wide*s,high*s,step)),...Array.from({length:ends},(_,i)=>put(wide*s,(1-i/ends*2)*high*s,step))])
    return [...lines,...rim,...broken.flatMap((is,i)=>is?two.flatMap(l=>[-.0125,.0125].map(d=>put(l,(i-1)*(BAR+GAP)+d,step*.9))):[])]
  })
}
// The great star of China and the star of Turkey are drawn by many sparks that
// stand in line along its edges: across, up, radius, where its first point
// looks, its colour. The size is that of the law.
const NOTCH=.42,FIFTH=Math.PI/5,great={zh:[5/30,.75,.15,Math.PI/2,1],tr:[.553,.5,.125,Math.PI,1]}
const corner=(k,r)=>{const a=k*FIFTH,far=(k%2?NOTCH:1)*r;return [Math.cos(a)*far,Math.sin(a)*far]}
const inStar=(x,y,r,first)=>{
  const a=Math.abs((((Math.atan2(y,x)-first)/(2*FIFTH)+.5)%1+1)%1-.5)*2*FIFTH,s=NOTCH*Math.sin(FIFTH)
  return Math.hypot(x,y)<r*s/(Math.cos(a)*s-Math.sin(a)*(NOTCH*Math.cos(FIFTH)-1))
}
function starOf([x,y,r,first,tone],step){
  const c=Math.cos(first),s=Math.sin(first)
  return [.95,.53,.16].flatMap(scale=>{
    const each=Math.max(1,Math.round(.70*r*scale/step))
    return Array.from({length:10*each},(_,i)=>{
      const k=Math.floor(i/each),part=i%each/each,[a,b]=[corner(k,r*scale),corner(k+1,r*scale)],px=a[0]+(b[0]-a[0])*part,py=a[1]+(b[1]-a[1])*part
      return [x+(px*c-py*s)/1.5,y+px*s+py*c,tone,step*(scale>.5?1:.8)]
    }).filter((_,i)=>scale>.2||i%2)
  })
}
// Is this place kept free for signs? Across and up from 0 to 1.
export function keptIn(code,u,v){
  if(great[code]){const [x,y,r,first]=great[code];return inStar((u-x)*1.5,v-y,r*1.13,first)}
  if(code!=='ko')return false
  return signs.some(({out,along,middle})=>{
    const x=(u-.5)*1.5-middle[0],y=v-.5-middle[1]
    return Math.abs(x*along[0]+y*along[1])<SPAN/2+RIM+.009&&Math.abs(x*out[0]+y*out[1])<DEEP/2+RIM+.009
  })
}
export const placedIn=(code,many)=>code==='ko'?barsOf(many):great[code]?starOf(great[code],stepOf(many)):[]
// For tests: the places of all broken bars.
export const breaks=()=>signs.flatMap(({out,middle,broken})=>broken.flatMap((is,i)=>is?[[.5+(middle[0]+out[0]*(i-1)*(BAR+GAP))/1.5,.5+middle[1]+out[1]*(i-1)*(BAR+GAP)]]:[]))

// When a spark comes home, from 0 to 1: the side of the staff first, and in
// between what the flag tells. The sun of Japan rises before its sky, the
// diamond of Brazil opens from the middle, the wheat of Ukraine grows from
// below, and the crosses of the Union Jack stand before its blue.
const far=(u,v)=>Math.min(1,Math.hypot((u-.5)*1.5,v-.5)/.9),near=(a,b)=>(u,v,tone)=>tone===a?.1:b
const tales={ja:(u,v,tone)=>tone===1?.35*v:.35+.65*far(u,v),br:far,uk:(u,v)=>v,en:(u,v,tone)=>tone===2?.1+.25*u:tone===1?.45:.8,tr:near(1,.7),zh:near(1,.7),
  cs:(u,v,tone)=>tone===2?.5*u:.6,ko:(u,v,tone)=>tone===1||tone===2?.1:.35+.65*far(u,v),pt:far,es:(u,v)=>Math.abs(v-.5)*2}
export const orderOf=(code,u,v,tone)=>tales[code]?.35*u+.65*tales[code](u,v,tone):u

// Black fields that only smoulder. In Korea black is left out.
export const smouldering=code=>code!=='ko'&&burning(code).some(isBlack)
export const isWhite=(code,tone)=>burning(code)[tone]===WHITE
export const freeOfStars=(code,share)=>{const stars=starsOf(code);return (u,v)=>stars.every(([x,y,r])=>Math.hypot((u-x)*1.5,v-y)>r*share)}
