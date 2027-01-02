// The greeting, written by hand: a roundhand with a pointed pen. A stroke is a
// start and cubic curves in units: the small letters are 100 high, capitals
// 230. The pen presses on its way down and lifts on its way up, so the width
// of a line follows from its direction (`penOf` in greeting.js).
// Letters join at 45 over the line, each brings its own strokes and advance.
const small:Record<string,[number,number[][]]>={
  e:[64,[[0,45, 14,59,46,64,46,84, 46,95,38,101,29,101, 14,101,6,76,6,48, 6,18,16,0,32,0, 44,0,50,31,64,45]]],
  r:[92,[[0,45, 14,59,16,110,28,110, 37,110,34,95,44,93, 56,91,60,92,58,78, 55,58,46,42,46,22, 46,8,51,0,60,0, 72,0,78,31,92,45]]],
  i:[62,[[0,45, 11,56,20,82,26,100],[26,100, 22,78,15,46,15,26, 15,8,21,0,30,0, 42,0,48,31,62,45],[34,146, 33,141,32,137,31,133]]],
  h:[102,[[0,45, 20,65,64,146,64,198, 64,220,57,232,48,232, 33,232,27,200,23,150, 19,100,14,40,10,0],[12,14, 20,62,34,100,52,100, 66,100,66,84,63,66, 60,44,54,34,54,20, 54,6,60,0,69,0, 82,0,88,31,102,45]]],
  s:[78,[[0,45, 14,59,27,88,35,110],[35,110, 36,88,58,62,58,34, 58,12,44,0,28,0, 15,0,6,7,8,18],[28,0, 52,-2,64,31,78,45]]],
  t:[64,[[0,45, 12,57,24,90,32,122],[41,172, 35,130,18,62,17,28, 16,8,22,0,31,0, 44,0,50,31,64,45]]],
  m:[154,[[0,45, 10,55,13,100,25,100, 37,100,36,84,33,66, 30,44,27,20,24,0],[26,14, 33,62,48,100,64,100, 77,100,76,84,73,66, 70,44,67,20,64,0],[66,14, 73,62,88,100,104,100, 117,100,117,84,114,66, 111,44,106,34,106,20, 106,6,112,0,121,0, 134,0,140,31,154,45]]],
  a:[98,[[58,82, 54,96,44,102,34,100, 15,96,4,66,4,38, 4,14,12,0,24,0, 42,0,56,42,62,98],[62,100, 58,78,51,46,51,26, 51,8,57,0,66,0, 78,0,84,31,98,45]]],
  y:[84,[[0,45, 11,56,20,82,26,100],[26,100, 22,80,15,50,15,28, 15,8,23,0,34,0, 52,0,64,42,72,98]]]
}
// What the seed may change: flourishes. The words stay the same.
const entries=[ // into the M
  [[-34,54, -52,34,-44,-2,-14,-2, 24,-2,48,110,74,218]],
  [[-96,150, -122,186,-88,226,-44,214, 0,200,-20,60,-34,22, -44,-6,-20,-8,-6,6, 24,40,52,130,74,218]],
  [[-128,60, -128,14,-70,-20,-26,-4, 22,14,50,116,74,218]]]
const tails=[ // out of the y
  [[72,100, 66,50,60,-20,50,-66, 42,-104,28,-120,12,-120, -8,-120,-10,-98,4,-82, 26,-56,84,-30,128,8, 150,28,172,30,186,18]],
  [[72,100, 66,50,60,-20,50,-66, 40,-116,-2,-128,-44,-116, -104,-98,-140,-70,-190,-84, -224,-94,-226,-122,-200,-124]],
  [[72,100, 66,50,60,-20,50,-66, 42,-104,28,-120,10,-120, -14,-120,-14,-92,8,-78, 60,-46,130,-62,176,-26, 214,6,206,54,176,50, 152,46,162,14,190,16]]]
const bars=[ // across the t
  [[-14,112, 12,102,44,124,84,112]],
  [[-22,108, 20,100,70,134,140,130, 186,128,206,150,190,160]],
  [[-40,122, -20,96,30,106,70,116, 110,126,150,112,170,126]]]
const ends=[ // out of the last s
  [[28,0, 54,-2,70,30,92,44, 112,56,130,50,128,36]],
  [[28,0, 66,-4,90,26,120,28, 156,30,166,2,144,-8, 126,-14,116,6,132,14]],
  [[28,0, 58,-6,84,8,118,40, 146,66,176,62,182,40]]]
const curls=[ // the C begins with a curl
  [[100,164, 118,150,146,164,146,192, 146,216,126,232,102,232, 48,232,14,160,14,96, 14,36,42,-4,84,-4, 118,-4,138,23,160,45]],
  [[92,150, 78,176,100,200,122,186, 150,168,146,232,98,232, 46,232,14,160,14,96, 14,36,42,-4,84,-4, 118,-4,138,23,160,45]],
  [[178,206, 170,176,146,182,146,204, 146,222,126,232,102,232, 48,232,14,160,14,96, 14,36,42,-4,84,-4, 118,-4,138,23,160,45]]]
const SLANT=.30
const capitalM=entry=>[204,[...entry,[74,220, 82,150,88,70,92,2],[92,0, 116,60,146,150,168,218],[168,220, 160,150,152,70,152,30, 152,8,159,0,169,0, 183,0,190,31,204,45]]]

function wordOf(letters){
  const strokes=[];let x=0
  for(const [advance,list] of letters){
    for(const s of list)strokes.push(s.map((v,i)=>i%2?v:v+x+SLANT*s[i+1]))
    x+=advance
  }
  return {strokes,width:x}
}
export function greetingOf(swash){
  const {e,r,i,h,s,t,m,a,y}=small,with1=([w,list]:[number,unknown[]],more,cut=0)=>[w,[...list.slice(0,list.length-cut),...more]]
  return [wordOf([capitalM(entries[swash]),e,r,r,with1(y,tails[swash])]),
    wordOf([[160,curls[swash]],h,r,i,s,with1(t,bars[swash]),m,a,with1(s,ends[swash],1)])]
}

// The curves as arcs of a parabola, which keep the direction at every joint.
// Each knows how far along the whole greeting it lies: the fire runs by that.
const at=(c,u)=>{const v=1-u,k=[v*v*v,3*v*v*u,3*v*u*u,u*u*u];return [0,1].map(j=>k[0]*c[j]+k[1]*c[j+2]+k[2]*c[j+4]+k[3]*c[j+6])}
const along=(c,u)=>{const v=1-u,k=[v*v,2*v*u,u*u];return [0,1].map(j=>k[0]*(c[j+2]-c[j])+k[1]*(c[j+4]-c[j+2])+k[2]*(c[j+6]-c[j+4])+1e-6)}
export function arcsOf(words,fine=1){
  const rows=[]
  words.forEach(({strokes},word)=>strokes.forEach(stroke=>{
    const first=rows.length
    for(let i=0;i+7<stroke.length;i+=6){
      const c=stroke.slice(i,i+8),[a,b]=[along(c,.02),along(c,.98)],mid=along(c,.5)
      const turn=(p,q)=>Math.abs(Math.atan2(p[0]*q[1]-p[1]*q[0],p[0]*q[0]+p[1]*q[1])),n=Math.max(1,Math.min(6,Math.ceil((turn(a,mid)+turn(mid,b))/(.62/fine))))
      for(let k=0;k<n;k++){
        const p=at(c,k/n),q=at(c,(k+1)/n),d=along(c,k/n),f=along(c,(k+1)/n),cross=d[0]*f[1]-d[1]*f[0],gap=[q[0]-p[0],q[1]-p[1]]
        const s=Math.abs(cross)<1e-3?-1:(gap[0]*f[1]-gap[1]*f[0])/cross,far=Math.hypot(...gap)/Math.hypot(...d)
        const knee=s>0&&s<far*1.6?[p[0]+d[0]*s,p[1]+d[1]*s]:[(p[0]+q[0])/2,(p[1]+q[1])/2]
        const long=(Math.hypot(knee[0]-p[0],knee[1]-p[1])+Math.hypot(q[0]-knee[0],q[1]-knee[1])+Math.hypot(...gap))/2
        rows.push({p,knee,q,word,long,start:false,end:false})
      }
    }
    rows[first].start=true;rows.at(-1).end=true
  }))
  const total=rows.reduce((n,r)=>n+r.long,0);let sum=0
  for(const r of rows){r.from=sum/total;r.part=r.long/total;sum+=r.long}
  return rows
}
