// The figures of a year, drawn with a broad pen: strokes of cubic curves in
// units, a figure is 100 high. Behind each curve stand the widths of the pen
// at its joints, so that broad and narrow parts follow the hand.
const pen=(way,...widths)=>({way,widths})
const six=[pen([53,93, 34,87,9,66,8,35, 8,15,18,5,33,5, 49,5,57,17,57,31, 57,47,47,57,34,57, 22,57,12,49,9,36],8,19,10,18,9,9)]
const figures=[
  [pen([33,95, 15,95,8,74,8,50, 8,26,15,5,33,5, 51,5,58,26,58,50, 58,74,51,95,33,95],9,19,9,19,9)],
  [pen([13,75, 22,79,31,87,37,96],6,13),pen([37,95, 37,64,37,34,37,5],17,19),pen([15,5, 27,2,46,8,59,4],7,9)],
  [pen([9,71, 7,86,18,95,32,95, 47,95,56,86,56,72, 56,50,29,30,7,9],14,10,19,9),pen([7,9, 19,16,31,3,46,4, 57,5,62,11,66,23],9,17,5)],
  [pen([9,77, 11,89,21,95,32,95, 46,95,53,87,53,76, 53,62,42,54,27,53],13,9,16,8),pen([27,53, 47,54,58,43,58,29, 58,13,45,5,29,5, 17,5,8,11,7,24],8,19,9,14)],
  [pen([45,96, 33,72,18,50,4,33],11,9),pen([4,33, 22,30,44,34,65,31],10,8),pen([45,95, 45,64,45,34,45,4],15,19)],
  [pen([18,92, 32,87,46,90,60,99],13,6),pen([18,93, 16,80,15,68,14,55],10,9),pen([14,55, 20,62,27,64,33,64, 49,64,58,51,58,35, 58,16,45,5,28,5, 16,5,8,11,7,23],8,10,19,9,14)],
  six,
  [pen([7,79, 9,95,21,93,32,91, 43,89,53,90,62,96],7,15,10),pen([62,96, 49,73,31,48,28,4],9,20)],
  [pen([33,95, 20,95,13,86,13,76, 13,64,24,58,34,53, 47,46,58,40,58,26, 58,12,47,5,33,5, 18,5,8,13,8,26, 8,40,20,47,32,53, 44,59,53,65,53,76, 53,87,45,95,33,95],8,14,14,17,9,17,10,13,8)],
  six.map(({way,widths})=>pen(way.map((x,i)=>i%2?100-x:66-x),...widths))
]
const at=(c,u)=>{const v=1-u,k=[v*v*v,3*v*v*u,3*v*u*u,u*u*u];return [0,1].map(j=>k[0]*c[j]+k[1]*c[j+2]+k[2]*c[j+4]+k[3]*c[j+6])}

// Metres: a figure of the year and the room the flames need around it.
const TALL=2.85
const UNIT=TALL/100,STEP=74,GRID=.026,SIDE=.55,UNDER=.45,OVER=1.15,REACH=.55
// Places on the middle line, even in their distance: [x, y, half width].
function linesOf(digits,drawn:(index:number)=>boolean=()=>true){
  const wide=(digits.length-1)*STEP+66
  return digits.flatMap((digit,n)=>!drawn(n)?[]:figures[digit].map(({way,widths})=>{
    const fine=[]
    for(let i=0;i*6+7<way.length;i++)for(let k=i?1:0;k<=24;k++){
      const u=k/24,s=u*u*(3-2*u)
      fine.push([...at(way.slice(i*6,i*6+8),u),widths[i]+(widths[i+1]-widths[i])*s])
    }
    const line=[];let far=0
    fine.forEach((p,i)=>{
      const q=fine[i-1]
      if(q)far+=Math.hypot(p[0]-q[0],p[1]-q[1])
      if(!i||far>=2.2||i===fine.length-1){line.push([(p[0]+n*STEP-wide/2)*UNIT,(p[1]-50)*UNIT,p[2]*UNIT/2]);far=0}
    })
    return line
  }))
}
// The picture the fire is drawn from. A cell knows its distance to the edge
// of the nearest stroke (below zero inside), half the width of that stroke,
// how much heat rises to it from a stroke below, and how much falls to it.
function pictureOf(lines,half,low,high){
  const nx=Math.ceil(2*half/GRID),ny=Math.ceil((high-low)/GRID),cells=new Float32Array(nx*ny*4)
  for(let i=0;i<nx*ny;i++){cells[i*4]=REACH;cells[i*4+1]=.2}
  const cell=(v,from,n)=>Math.min(n,Math.max(0,Math.round((v-from)/GRID)))
  for(const line of lines)for(let k=1;k<line.length;k++){
    const [ax,ay,aw]=line[k-1],[bx,by,bw]=line[k],dx=bx-ax,dy=by-ay,long=dx*dx+dy*dy||1e-9,far=REACH+Math.max(aw,bw)
    const x0=cell(Math.min(ax,bx)-far,-half,nx),x1=cell(Math.max(ax,bx)+far,-half,nx),y0=cell(Math.min(ay,by)-far,low,ny),y1=cell(Math.max(ay,by)+far,low,ny)
    for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
      const x=-half+(i+.5)*GRID-ax,y=low+(j+.5)*GRID-ay,u=Math.min(1,Math.max(0,(x*dx+y*dy)/long)),ex=x-dx*u,ey=y-dy*u
      const w=aw+(bw-aw)*u,d=Math.sqrt(ex*ex+ey*ey)-w,o=(j*nx+i)*4
      if(d<cells[o]){cells[o]=d;cells[o+1]=w}
    }
  }
  const stroke=(i,j)=>Math.min(1,Math.max(0,.5-cells[(j*nx+i)*4]/GRID))
  // Heat climbs from row to row, spreads a little and is spent on the way.
  const spread=(channel,first,step,spent)=>{
    for(let j=first;j>=0&&j<ny;j+=step)for(let i=0;i<nx;i++){
      const from=((j-step)*nx+i)*4+channel,v=j===first?0:cells[from]*.70+(cells[i?from-4:from]+cells[i<nx-1?from+4:from])*.15
      cells[(j*nx+i)*4+channel]=Math.max(stroke(i,j),v*spent)
    }
  }
  spread(2,0,1,Math.exp(-GRID/.42))
  spread(3,ny-1,-1,Math.exp(-GRID/.16))
  // The lowest edge of every column: there the fire pours out.
  const edges=[]
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)if(stroke(i,j)>.5){edges.push([-half+(i+.5)*GRID,low+j*GRID]);break}
  return {cells,nx,ny,edges}
}
// What another figure was last year. A year with one more figure than the last
// one has no old ones: they would not lie on the same places.
function agedOf(digits){
  const old=[...String(Math.max(0,+digits.join('')-1))].map(Number),fresh=digits.map((d,n)=>old.length===digits.length&&d!==old[n])
  return {old,fresh:fresh.every(Boolean)?fresh.map(()=>false):fresh}
}
const known=new Map()
export function figuresOf(year){
  const digits=[...String(Math.min(9999,Math.max(0,Math.round(year)||0)))].map(Number),key=digits.join('')
  if(!known.has(key)){
    const lines=linesOf(digits),wide=((digits.length-1)*STEP+66)/2*UNIT,half=wide+SIDE,low=-TALL/2-UNDER,high=TALL/2+OVER
    const {old,fresh}=agedOf(digits),now=pictureOf(lines,half,low,high),aged=fresh.some(Boolean),gone=linesOf(old,n=>aged&&fresh[n])
    known.set(key,{wide,half,low,high,fresh:[0,1,2,3].map(n=>+!!fresh[n]),places:lines.flat(),...now,old:{places:gone.flat(),cells:aged?pictureOf(gone,half,low,high).cells:null}})
  }
  return known.get(key)
}
