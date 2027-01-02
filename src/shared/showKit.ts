import {accentOf,dice,SOFT} from '../core/formKit/index.js'

// What every wonder starts from: the parts of an accent, the clock in seconds
// and the lamp of the stage, which stands where the effect is brightest.
export const TONES='uniform vec3 deep,body,glow;\n'
// Shader text in which every number is written as a float: moments and sizes
// are shared with the script, and there 5 is 5.
export const gl=(text,...values)=>text.reduce((all,part,i)=>{
  const v=values[i-1],n=typeof v==='number'?String(+v.toFixed(5)):v
  return all+(typeof v==='number'&&!n.includes('.')?n+'.':n)+part
})
const seconds='float now(){return life*cycle;}\nfloat rise(float a,float b){return smoothstep(a,b,life*cycle);}\n'

// `own` is the plan of the seed. H opens the shape and the paint of a part, G a
// drawing on the ground (which has a `spot` of its own),
// M the way of motes, whose vertex code already has `life`.
const G='uniform float life,cycle,again,size,wild,way,turn,pattern,force;\n'+seconds
export function wonder(group,recipe,own,{spots=[[0,0,0]],style=SOFT,axis,uniforms={}}:{spots?:number[][],style?:typeof SOFT,axis?:number[],uniforms?:object}={}){
  const a=accentOf(group,recipe,own,{spots,style,axis,colors:{force:{value:recipe.hitPower??1},...uniforms}})
  const at='uniform float force;\n'+a.at+seconds
  // Far away a wonder keeps its plan and loses copies: `crowd` counts loose
  // matter, `thin` leaves out some of the rows that were laid out in full.
  const share=a.detail.pick(1,.62,.3),crowd=(count,least)=>a.detail.copies(Math.round(count*share),least)
  const thin=rows=>rows.filter((_,i)=>Math.floor((i+1)*share)>Math.floor(i*share)||share===1)
  return {...a,crowd,thin,group,M:at,H:'uniform float life;\n'+at,G,s:t=>t/recipe.duration}
}

export const common=<T extends object=Record<never,never>>(seed:number,extra?:(roll:ReturnType<typeof dice>)=>T)=>{
  const roll=dice(seed)
  return {roll,direction:roll.sign(),size:roll.range(.94,1.06),path:roll.range(.75,1.3),pattern:roll.range(0,40),...extra?.(roll)}
}

const ease=u=>{const v=Math.min(1,Math.max(0,u));return v*v*(3-2*v)}
// cues: {at,rise,fall,power,place:[x,y,z] or t => place}. The strongest wins.
export function lamp(w,cues,update:(t:number,...wind:number[])=>void=()=>{}){
  const tick=(t,...wind)=>{
    w.tick(t,...wind)
    update(t,...wind)
    let best=0,place=null
    for(const c of cues){
      const p=c.power*ease((t-c.at)/(c.rise??.12))*(1-ease((t-c.at-(c.rise??.12)-(c.hold??0))/(c.fall??1)))
      if(p>best){best=p;place=typeof c.place==='function'?c.place(t):c.place}
    }
    w.group.userData.light=best>.02?{position:[...place],intensity:best*(w.uniforms.force.value),distance:14}:null
  }
  tick.dispose=()=>w.tick.dispose()
  return tick as typeof tick & {beyond?:(seconds:number)=>void,light?:unknown}
}
