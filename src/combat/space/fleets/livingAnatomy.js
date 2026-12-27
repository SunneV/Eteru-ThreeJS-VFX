// Mineral-lined nerves are integral to the growing hull. Their colour
// selects a hot or cool channel on the same living material as the skin.
const cyan='#74d6cb',amber='#ffa546',pearl='#9b866c'
function line(d,color,s,options,...rows){
  d.tube(color,{light:2.2,sides:5,steps:2,...options},...rows.map(([x,y,z,r,w=r])=>[x,y,s*z,r,w]))
}

// Two stepped blades. The line leaves the bone under the arm to expose
// the energy cable, then rejoins the leading edge for its final taper.
export function sickles(d,small){
  for(const s of [-1,1]){
    const flex={sway:.18,stiff:2.2,seed:s}
    line(d,cyan,s,flex,[.61,.3,.26,.034],[-.13,.14,1.21,.055],[-.1,.53,2.1,.047],
      [.81,.491,2.848,.04],[2.12,.041,2.52,.022],[3.23,-.4,2.165,0])
    line(d,amber,s,{steps:1,gape:.24},[1.4,.175,.28,.041],[2.06,.394,.375,.047],[2.57,.535,.491,0])
    if(small)continue
    line(d,pearl,s,{...flex,light:-1},[.48,.051,.83,.082],[-.24,.232,1.87,.076],
      [.2,.399,2.55,.055],[1.26,.347,2.73,.038],[2.83,-.25,2.25,0])
    line(d,cyan,s,{sway:.31,seed:s,steps:1},[-.97,.077,.14,.026],[-2.35,.2,.516,.032],
      [-3.23,.32,.82,.018],[-3.88,.595,1.018,0])
    line(d,amber,s,{steps:1,gape:.29},[1.98,-.3,.359,.04],[2.64,-.512,.47,.03],[3.65,-.23,.16,0])
  }
}

// The Thresher feeds its pincer from a suspended venom reservoir. The
// two pylons lean into the stinger, away from the straight firing line.
export function reservoir(d,small){
  d.tube(amber,{sides:small?6:9,steps:2,light:1.55,sway:.2,base:1},
    [-1.29,3.55,0,0,0],[-1.17,3.26,0,.24,.31],[-.81,2.91,0,.36,.33],[-.51,2.54,0,.19,.18],[-.19,2.17,0,0,0])
  for(const s of [-1,1]){
    line(d,cyan,s,{sway:.29,stiff:2.4},[-3.55,.43,.09,.046],[-4.37,1.32,.132,.066],
      [-4.47,2.36,.1,.041],[-3.61,3.24,.124,.05],[-1.96,3.75,.132,.045],[-.76,3.59,.188,0])
    line(d,amber,s,{sway:.22},[1.14,.91,.52,.056],[.94,1.96,.79,.073],
      [-.26,2.76,.62,.046],[-1.02,3.29,.201,.041],[-1.64,3.65,.066,0])
    line(d,pearl,s,{light:-1,sway:.22},[1.51,.64,.741,.164,.125],[1.07,1.94,.874,.136,.075],
      [.46,2.59,.79,.113,.052],[-.81,2.96,.536,.078,.062],[-1.65,3.63,.068,0])
    line(d,cyan,s,{gape:.51},[2.62,.108,.83,.066],[3.27,.41,1.32,.085],
      [4.51,.126,1.69,.048],[5.53,-.115,1.652,.031],[6.68,-.52,.93,0])
    if(small)continue
    line(d,cyan,s,{sway:.41,seed:1+s},[.52,.64,.77,.041],[.38,.93,1.72,.071],
      [-.43,1.02,2.64,.044],[-1.53,1.22,3.65,.04],[-3.57,1.8,3.73,0])
    for(let i=0;i<4;i++){
      const u=i*.27
      line(d,pearl,s,{light:-1,sway:.2,base:1,steps:1},[-1.43+u,3.54-u,.11,.06],
        [-1.01+u,3.35-u,.536,.04],[-.85+u,2.96-u,.08,0])
    }
  }
}

// The main ventral chamber has five separate feed lines. From above,
// long illuminated strakes explain the bend and span of each wing.
export function baleen(d,small){
  for(const s of [-1,1]){
    line(d,cyan,s,{sway:.57,seed:s},[3.17,.71,1.64,.117],[2.74,.61,3.5,.098],
      [1.01,-.02,4.52,.087],[-1.87,-.793,5.51,.076],[-4.32,-1.34,5.995,0])
    line(d,amber,s,{sway:.22,seed:s},[4.28,.26,1.42,.09],[3.38,.49,1.96,.107],
      [.12,1.07,2.27,.073],[-2.05,1.03,1.81,.06],[-4.69,.77,1.09,.064],[-5.37,.66,1.01,0])
    line(d,cyan,s,{gape:.48},[4.74,.34,1.27,.115],[5.744,.356,1.86,.119],
      [6.97,.59,2.01,.058],[8.66,-.238,1,0])
    if(small)continue
    for(let i=0;i<5;i++){
      const x=2.61-1.32*i,r=2.49-.12*Math.abs(i-2)
      line(d,amber,s,{sway:.25,seed:i},[x,.16,r*.712,.123],[x+.22,-.84,r,.093],
        [x+.44,-2.36,r*.764,.084],[x+.67,-2.63,.83,.036],[x+.18,-1.94,.18,0])
    }
    line(d,cyan,s,{sway:.27,seed:s},[4,.238,1.62,.075],[4.92,-.97,2.31,.084],
      [5.36,-2.43,2.46,.06],[6.7,-3.49,1.73,.046],[8.03,-3.26,.84,0])
  }
}
