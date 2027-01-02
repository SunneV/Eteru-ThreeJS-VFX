import * as T from 'three'
import {mulberry32} from '../rng.js'

// Structure first: a form draws its counts, layout and proportions from one
// stream, so two seeds differ in build and not only in jitter.
export function dice(seed,salt=0){
  const next=mulberry32((seed>>>0)+Math.imul(salt+1,40503))
  return {
    next,
    range:(a,b)=>a+(b-a)*next(),
    int:(a,b)=>a+Math.floor(next()*(b-a+1)),
    pick:list=>list[Math.floor(next()*list.length)],
    chance:p=>next()<p,
    sign:()=>next()<.5?-1:1
  }
}

// What the seed decides in an accent. `count` and `debris` are ranges, a form
// may add claims of its own.
export function accentPlan(seed,{count,debris}){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),count:roll.int(...count as Parameters<typeof roll.int>),debris:roll.int(...debris as Parameters<typeof roll.int>),direction:roll.sign(),
    pattern:roll.range(0,40),path:roll.range(.75,1.3),size:roll.range(.94,1.08)}
}

// Three levels of detail. The hero keeps its build on every level: `pick`
// lowers its tessellation, `copies` thins only the secondary matter. The
// engine has already lowered `density` for the distance.
export function detailOf(recipe){
  const level=recipe.quality==='eco'?2:Math.min(2,recipe.lod??0)
  return {level,
    pick:(...levels)=>levels[level],
    copies:(count,least=0)=>Math.max(least,Math.round(count*(recipe.density??1)))}
}

export function paletteOf(recipe){
  const cell=(hex,to?,amount=0)=>({value:new T.Color(hex).lerp(new T.Color(to??hex),amount)})
  const [deep,body,glow]=recipe.colors
  return {deep:cell(deep),body:cell(body),glow:cell(glow),mix:cell}
}

// `life` runs from 0 to 1 over a one-shot. For a loop it is the phase, so all
// motion has to use whole turns of it.
export function clockOf(recipe){
  const cycle=recipe.duration||2.4
  const uniforms={life:{value:0},cycle:{value:cycle},breeze:{value:new T.Vector2()}}
  function tick(t,wx=0,wz=0){
    const turn=t/cycle
    uniforms.life.value=recipe.loop?turn-Math.floor(turn):Math.min(1,turn)
    uniforms.breeze.value.set(wx,wz).clampLength(0,9)
  }
  return {uniforms,tick}
}
