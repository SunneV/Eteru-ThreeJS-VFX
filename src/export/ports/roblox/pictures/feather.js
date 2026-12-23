import {blend,held,lattice,mix,painted,plus,smooth,strata,times} from './noise.js'

// One feather of fire as `richly` in formKit/firebird.js draws it: flesh on a
// hot quill, barbs, a bright rim, fire that eats the end. The quill is at the
// foot of the picture, the tip on top.
// long: metres it stands for, torn: how ragged the fire makes it, point: where
// it is widest, dark: how deep its foot lies in the shadow of the row above.
export function feather({width,height,long,torn,point,dark,id,pattern,deep,body,glow}){
  const pale=blend(body,glow,.20),bright=times(blend(body,glow,.62),1.2)
  return painted(width,height,(a,b)=>{
    const v=1-b,side=(a-.5)*2.46,vane=Math.max(0,Math.sin(Math.PI*(v*.95+.03)**point))**.52,wide=(.1+.9*vane)*(side<0?.8:1.2)*mix(.22,1,smooth(-.02,.16,v))
    // The tip leans a little, as a quill does.
    const across=(side-.10*v*v)/wide
    if(Math.abs(across)>1)return null
    const x=across+.12,ax=Math.abs(x),n=strata(x*1.1+id,v*2.1*long,id*.3+pattern),fine=lattice(x*5+n*3,v*7*long+n*2,id+pattern),hair=lattice(x*13+n*5,v*3.2*long,id+pattern+9)
    const barb=.5+.5*Math.sin((v*long*8-ax*2.4+n*2.2+.5*fine)*6.2832),edge=1-Math.abs(across)
    // Tongues lick out of the end.
    const lick=smooth(.45,1,v),tongue=strata(x*2.6+id,v*1.3*long+9,id)-.5
    const left=1.1*edge+1.15*(1-v)+torn*(1.35*(n-.5)+.5*(fine-.5)+.22*(hair-.5)+1.6*lick*tongue)-.40-.2*v-.30*smooth(.8,1,v)
    if(left<=0)return null
    const quill=smooth(.11*(1-v)+.02,0,ax)*(1-.7*v),rim=smooth(.40,.10,left)*smooth(0,.2,v+.1)
    const heat=held((.34+.16*(1-v)+.42*quill+.20*(barb-.5)*(1-.5*v)+.80*(n-.5)+.40*rim+.10*lick)/1.1)*1.1
    const round=1-.55*ax*ax,shade=mix(dark,1,smooth(.02,.42,v))*mix(.6,1,smooth(0,.3,edge))*round
    let col=blend(times(deep,.45),times(blend(deep,body,.3),1.05),smooth(.06,.36,heat))
    col=blend(col,times(body,1.1),smooth(.32,.66,heat))
    col=blend(col,bright,smooth(.68,1.05,heat))
    // Light of the key on the arch of the vane.
    const gloss=Math.max(0,1-((across+.38)/.5)**2)**3
    // What lies in the shadow turns red and not olive.
    const lit=Math.max(shade,.75*rim)
    col=plus([col[0]*lit**.8,col[1]*lit**1.15,col[2]*lit**1.3],pale,.30*gloss*(1-.6*v)*shade+.62*rim*(.4+.6*smooth(.02,.3,v)))
    return [...col,smooth(0,.13,left)*(1-.15*v*v)*smooth(1,.97,v)]
  })
}
// The skin of the body: small feathers that lie over one another like scales,
// round from side to side. It repeats along the body.
export function scales({size,pattern,deep,body,glow}){
  const across=7,along=6,pale=blend(body,glow,.4)
  return painted(size,size,(a,b)=>{
    const x=a*2-1,v=1-b,depth=Math.sqrt(Math.max(0,1-x*x)),turn=Math.asin(x)/Math.PI+.5
    let gx=turn*across,gy=v*along
    const row=Math.floor(gy);gx+=.5*(row%2)
    const column=Math.floor(gx),fx=gx-column-.5,fy=gy-row,d=Math.hypot(fx*1.9,1-fy),id=lattice(column*3.7,(row%along)*5.3,pattern)
    const n=lattice(turn*7,v*along,pattern)*.5+lattice(turn*19,v*along*2,pattern+4)*.5,rim=smooth(.55,.98,d)*(1-smooth(1,1.08,d)),low=smooth(1,1.12,d)
    const heat=.22+.2*id+.30*rim+.8*(n-.5)-.22*low+.16*depth
    let col=blend(times(deep,.55),times(body,.98),smooth(.12,.55,heat))
    col=blend(col,times(blend(body,glow,.6),1.1),smooth(.55,.98,heat))
    // Its edge glows against the dark behind it.
    return [...plus(times(col,.62+.38*depth),pale,.45*(1-depth)**2+.16*rim),smooth(0,.16,depth)]
  })
}
