import {DataTexture,DataUtils,HalfFloatType,LinearFilter,RGBAFormat} from 'three'

// What deep water does when something strikes it, as one table for every size
// of blow. The water gives way, a wall runs out round the hollow, the hollow
// closes and throws up a hill in its middle, and what is left runs away as a
// train of rings, the long ones ahead of the short ones, until it lies still.
// That is the ring solution for gravity waves (Cauchy and Poisson): every
// length of wave k swings by itself with the root of k. The hollow is as wide
// as 1 and as deep as 1, time runs in roots of its width over g. A real ring gets
// lower as it gets longer: here it keeps more of its height, so it is still seen
// at the shore.
export const WAVES=16
const FAR=18,LONG=15,COLUMNS=256,ROWS=160,PARTS=150
// The Bessel function of order 0 and of order 1 (Abramowitz and Stegun 9.4).
const j0=x=>{
  if(x<3){const y=x*x/9;return 1+y*(-2.2499997+y*(1.2656208+y*(-.3163866+y*(.0444479+y*(-.0039444+y*.00021)))))}
  const y=3/x;return (.79788456+y*(-.00000077+y*(-.0055274+y*-.00009512)))*Math.cos(x-.78539816+y*(-.04166397+y*(-.00003954+y*.00262573)))/Math.sqrt(x)
}
const j1=x=>{
  if(x<3){const y=x*x/9;return x*(.5+y*(-.56249985+y*(.21093573+y*(-.03954289+y*(.00443319+y*(-.00031761+y*.00001109))))))}
  const y=3/x;return (.79788456+y*(.00000156+y*(.01659667+y*.00017105)))*Math.cos(x-2.35619449+y*(.12499612+y*(.0000565+y*-.00637879)))/Math.sqrt(x)
}
let table,heights
// A texel holds the height and the slope outwards.
export function swellTable(){
  if(table)return table
  const dk=6.6/PARTS,ks=Array.from({length:PARTS},(_,i)=>(i+.5)*dk),height=new Float32Array(COLUMNS*PARTS),slope=new Float32Array(COLUMNS*PARTS),sums=new Float32Array(COLUMNS*ROWS*2)
  for(let c=0;c<COLUMNS;c++){const r=c/(COLUMNS-1)*FAR;ks.forEach((k,i)=>{height[c*PARTS+i]=j0(k*r);slope[c*PARTS+i]=-k*j1(k*r)})}
  let least=0
  for(let row=0;row<ROWS;row++){
    const t=row/(ROWS-1)*LONG,ends=1-Math.max(0,(t-LONG*.72)/(LONG*.28))**2
    // Short waves tire sooner than long ones.
    const own=ks.map(k=>-(k**2.5)*Math.exp(-k*k/4-.028*k*k*t)*Math.sin(Math.sqrt(k)*t)*dk*ends)
    for(let c=0;c<COLUMNS;c++){let h=0,s=0;for(let i=0,o=c*PARTS;i<PARTS;i++,o++){h+=own[i]*height[o];s+=own[i]*slope[o]}const o=(row*COLUMNS+c)*2,r=c/(COLUMNS-1)*FAR,rim=(1-Math.max(0,(c/(COLUMNS-1)-.85)/.15)**2)*(1+.42*Math.max(0,r-1));sums[o]=h*rim;sums[o+1]=s*rim;least=Math.min(least,h)}
  }
  heights=sums.map(v=>v/-least)
  const data=new Uint16Array(COLUMNS*ROWS*4)
  for(let i=0;i<COLUMNS*ROWS;i++){data[i*4]=DataUtils.toHalfFloat(sums[i*2]/-least);data[i*4+1]=DataUtils.toHalfFloat(sums[i*2+1]/-least)}
  table=new DataTexture(data,COLUMNS,ROWS,RGBAFormat,HalfFloatType)
  table.minFilter=table.magFilter=LinearFilter;table.userData.shared=true;table.needsUpdate=true
  return table
}
// Seconds run `QUICK` times as fast as in a real lake.
export const QUICK=1.55
export const ageOf=(age,wide)=>age*QUICK/Math.sqrt(wide/9.81)
// How many seconds a blow of this width is felt.
export const lastsOf=wide=>LONG*Math.sqrt(wide/9.81)/QUICK
// The height at a place of a list of waves [x, z, seconds since, width, depth],
// for what floats on them and for the eye that must stay over them.
export function swellHeight(waves,x,z){
  swellTable()
  let sum=0
  for(const [wx,wz,age,wide,deep] of waves){
    const c=Math.hypot(x-wx,z-wz)/wide/FAR*(COLUMNS-1),r=Math.max(0,ageOf(age,wide))/LONG*(ROWS-1),i=Math.floor(c),j=Math.floor(r),u=c-i,v=r-j,h=(a,b)=>heights[(b*COLUMNS+a)*2]
    if(i<COLUMNS-1&&j<ROWS-1)sum+=deep*((h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v)
  }
  return sum
}

// GLSL. `vec3 swell(vec2 p)`: height and both slopes of all waves at a place in
// metres. `foamed` is how much air the blows have beaten into the water there.
export const swellCode=`
uniform sampler2D uSwell;
// Place, age in its own time and width; how high.
uniform vec4 uWave[${WAVES}];
uniform float uHigh[${WAVES}];
float foamed;
vec3 swell(vec2 p){
  vec3 sum=vec3(0.);foamed=0.;
  for(int i=0;i<${WAVES};i++){
    float high=uHigh[i];
    if(high==0.)continue;
    vec4 w=uWave[i];vec2 d=(p-w.xy)/w.w;float r=length(d);
    if(r>${FAR.toFixed(1)}||w.z>${LONG.toFixed(1)})continue;
    vec2 h=textureLod(uSwell,vec2((r/${FAR.toFixed(1)}*${(COLUMNS-1).toFixed(1)}+.5)/${COLUMNS}.,(w.z/${LONG.toFixed(1)}*${(ROWS-1).toFixed(1)}+.5)/${ROWS}.),0.).xy*high;
    sum+=vec3(h.x,d/max(r,1e-3)*h.y/w.w);
    foamed+=min(1.,high*.5)*exp(-w.z*.30)*smoothstep(1.3+.55*w.z,.4+.35*w.z,r)*smoothstep(0.,.5,w.z);
  }
  return sum;
}
`
