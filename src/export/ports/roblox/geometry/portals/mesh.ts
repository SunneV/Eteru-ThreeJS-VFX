export const tau=2*Math.PI
export const clamp=x=>Math.max(0,Math.min(1,x))
const fract=x=>x-Math.floor(x)
export function smooth(a,b,x){
  const u=clamp((x-a)/(b-a))
  return u*u*(3-2*u)
}

// Same lattice and cubic interpolation as hash21_a and field in the source.
function hash(x,y){
  let a=fract(.1031*x),b=fract(.103*y),c=fract(.0973*x)
  const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33)
  return fract((a+b+2*d)*(c+d))
}
export function field(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j)
  const lo=hash(i,j)*(1-u)+hash(i+1,j)*u
  return lo*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
}

// Keep each gate or path in its own contiguous island. No neighbouring
// slots share triangles. Their motion masks can switch independently.
export function layout(slots,capacity,describe){
  const entries=slots.map(s=>describe(s)).sort((a,b)=>b.rank-a.rank)
  const chosen=[]
  let left=capacity
  for(const a of entries){
    const cost=a.extra+a.steps*a.unit
    if(!a.rank||cost>left)continue
    left-=cost
    chosen.push(a)
  }
  while(left){
    let best,score=0
    for(const a of chosen){
      if(a.steps>=a.max||a.unit>left)continue
      const merit=a.rank/(a.steps+1)
      if(merit>score){best=a;score=merit}
    }
    if(!best)break
    best.steps++
    left-=best.unit
  }
  const indices=[]
  let n=0
  for(const a of chosen){
    a.start=n
    a.faces(indices,n,a)
    n+=a.steps*a.unit+a.extra
  }
  return buffer(n,Uint16Array.from(indices),chosen)
}

export function band(faces,start,rows,sides){
  for(let i=1;i<rows;i++)for(let j=0;j<sides;j++){
    const a=start+(i-1)*sides+j,b=start+(i-1)*sides+(j+1)%sides
    faces.push(a,a+sides,b,b,a+sides,b+sides)
  }
}

export function buffer(n,indices,slots){
  const world=new Float32Array(4*n),colors=new Float32Array(4*n)
  let m,u,alpha
  function begin(matrix,uniforms){
    m=matrix;u=uniforms;alpha=u.strength*(u.uPlayEnvelope??1)
    world.fill(0);colors.fill(0)
  }
  function put(i,x,y,z,ink,ray,star,opacity){
    const k=4*i
    world[k]=m[0]*x+m[4]*y+m[8]*z+m[12]
    world[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13]
    world[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
    world[k+3]=1
    colors[k]=ink*u.ink.r+ray*u.ray.r+star*u.star.r
    colors[k+1]=ink*u.ink.g+ray*u.ray.g+star*u.star.g
    colors[k+2]=ink*u.ink.b+ray*u.ray.b+star*u.star.b
    colors[k+3]=clamp(alpha*opacity)
  }
  return {n,indices,slots,world,colors,begin,put}
}
