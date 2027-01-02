// Judges the numbers a survey of an effect returns (mcp/render/look/survey.js).
// A finding names a fault a viewer would see. It never changes the effect.
//   fault: broken, do not show it.  warn: look at it.  note: worth knowing.
export const limits={
  empty:.0015,        // coverage no moment reaches
  faint:.0016,        // energy of the best moment
  small:.012,         // coverage of the best moment
  late:.2,lateSeconds:.75, // share of the take, and seconds, before anything shows
  gap:.6,             // seconds without a picture in the middle of a take
  cut:.22,            // energy left on the last frame, against the best one
  vanish:.4,dark:.3,  // share of the best energy that goes out in one step, for so many seconds
  still:.0004,        // median change from step to step
  flat:.16,           // weakest side against the strongest
  white:.045,         // share of the picture burnt to white
  whiteTime:2,whiteSpan:.1, // in so many of the chosen moments, so many seconds apart
  crop:.3,            // energy outside the picture
  loop:3.2,loopFloor:.05,loopShare:.5, // step across the seam against a usual busy step
  seed:.012,          // change a new seed makes
  gpu:9,calls:120,    // ms and draw calls at 1280 x 720
  ready:9000          // ms until the first picture, shaders included
}

const hints={
  error:'The page reported an error while drawing. Fix it before anything else.',
  hang:'Drawing did not finish. Look for a shader the compiler unrolls, such as noise in a loop.',
  empty:'Nothing shows in any moment. Check the runtime of the kind, the layer windows and the scale.',
  faint:'Hard to see against the studio. Raise the body of the effect before the bloom.',
  small:'Takes very little of the picture. Raise its size or bring the parts together.',
  late:'The take starts with an empty picture. Start the gather earlier or shorten the take.',
  gap:'The picture is empty in the middle of the take. Let an echo or debris carry over.',
  cut:'Still bright on the last frame, then gone. Give it time to fade.',
  vanish:'A large part goes out within one step. Let it break up or fade.',
  still:'Nothing moves. Check the time of the shader.',
  flat:'Almost gone from one side. Add depth, or a second plane across the first.',
  billboard:'Shows the same face from every side. Give it volume or parallax.',
  white:'Burnt to white over a large area. Lower the emission, keep the white for the hit.',
  crop:'Much of it lies outside the picture. Bring it closer or make it smaller.',
  loop:'The loop jumps at its seam. Match the first and the last pose.',
  seed:'A new seed changes nothing. Let it move counts, layout or order.',
  heavy:'Costs much of a frame. Check overdraw and the number of draws.',
  slow:'The first picture takes long. Share shaders or draw the parts one after another.'
}
const levels={error:'fault',hang:'fault',empty:'fault',late:'warn',flat:'warn',billboard:'warn',white:'warn',crop:'warn',cut:'warn',
  vanish:'warn',still:'warn',loop:'warn',faint:'warn',gap:'note',small:'note',seed:'note',heavy:'note',slow:'note'}
export const codes=Object.keys(hints)

// What an effect is meant to be decides which findings are none: a still does
// not move, weather fills the picture and a footprint lies on the ground.
const spread=new Set(['weather','environment','wind','smoke','water-flow','trail'])
const grounded=new Set(['footstep','ground-mark','trail'])
export function expected({type,role,playback}:{type?:string,role?:string,playback?:string}={}){
  const out=new Set()
  if(playback==='still')out.add('still')
  if(spread.has(type)||role==='ambient')out.add('crop')
  if(grounded.has(type)){out.add('flat');out.add('small')}
  return out
}

const round=n=>+n.toFixed(3)
const percentile=(list,p)=>list.length?[...list].sort((a,b)=>a-b)[Math.min(list.length-1,Math.floor(p*list.length))]:0

// Longest silence between two visible steps, in seconds, and where it starts.
function silence(take,step,from){
  let start=-1,longest=0,at=0,shown=false
  take.forEach((c,i)=>{
    if(c<from){if(shown&&start<0)start=i;return}
    if(start>=0&&(i-start)*step>longest){longest=(i-start)*step;at=start*step}
    start=-1;shown=true
  })
  return {longest,at}
}

export function judge(survey,taxonomy?,rule=limits){
  const out=[],meant=expected(taxonomy)
  const add=(code,value,at?)=>meant.has(code)||out.push({code,level:levels[code],value:typeof value==='number'?round(value):value,
    ...(at==null?{}:{at:round(at)}),hint:hints[code]})
  if(survey.error)return add(survey.hang?'hang':'error',survey.error),out
  if(survey.errors?.length)add('error',survey.errors[0].slice(0,300))
  const {duration,loop,step,frames,views,seeds,cost}=survey
  const count=survey.energy.length-(loop?3:0)
  const energy=survey.energy.slice(0,count),coverage=survey.coverage.slice(0,count)
  const best=Math.max(...energy),widest=Math.max(...coverage)
  if(widest<rule.empty)return add('empty',widest),out
  if(best<rule.faint)add('faint',best)
  else if(widest<rule.small)add('small',widest)

  const first=coverage.findIndex(c=>c>=.0008)*step
  if(!loop&&first>rule.lateSeconds&&first>rule.late*duration)add('late',first,first)
  const quiet=silence(coverage,step,.0004)
  if(quiet.longest>rule.gap)add('gap',quiet.longest,quiet.at)
  if(!loop&&energy.at(-1)>rule.cut*best)add('cut',energy.at(-1)/best,duration)
  // Sparse sparks flicker by nature: what goes out must stay out.
  const dark=Math.max(1,Math.round(rule.dark/step))
  if(best>=rule.faint)for(let i=1;i<count-1;i++){
    const before=energy[i-1],drop=before-energy[i]
    if(drop>rule.vanish*best&&Math.max(...energy.slice(i,i+1+dark))<=.5*before){add('vanish',drop/best,i*step);break}
  }
  const changes=survey.changes.slice(0,count-1)
  if(percentile(changes,.5)<rule.still&&percentile(changes,.9)<rule.still*4)add('still',percentile(changes,.5))
  if(loop){
    // A change is one at most, so a busy take needs another measure than a calm one.
    const seam=survey.changes[count-1]??0,usual=percentile(changes,.9)
    const jump=Math.min(rule.loop*usual,usual+rule.loopShare*(1-usual))
    if(seam>rule.loopFloor&&seam>jump&&seam>Math.max(...changes))add('loop',seam/Math.max(usual,1e-5),duration)
  }

  // A side that nearly disappears must do so at both moments looked at.
  const rounds=[]
  for(let i=0;i<views.length;i+=5)rounds.push(views.slice(i,i+5))
  const thin=rounds.map(sides=>{
    const strongest=Math.max(...sides.map(v=>v.energy)),level=sides.slice(0,4)
    return strongest>rule.faint?Math.min(...level.map(v=>v.energy))/strongest:1
  })
  if(thin.length&&Math.max(...thin)<rule.flat)add('flat',Math.max(...thin),views[0]?.t)
  // From behind, a body shows its mirrored outline. A card facing the camera
  // shows the same one. Only an outline that differs from its mirror tells.
  const [head]=views
  if(head&&head.own<.82&&head.back>.94&&head.back>head.mirrored+.12&&head.side>.92)add('billboard',head.back,head.t)

  const burnt=frames.filter(f=>f.white>rule.white)
  if(burnt.length>=Math.min(rule.whiteTime,frames.length)&&(frames.length<2||burnt.at(-1).t-burnt[0].t>=rule.whiteSpan))add('white',Math.max(...burnt.map(f=>f.white)),burnt[0].t)
  const strong=frames.filter(f=>f.energy>.25*Math.max(...frames.map(g=>g.energy)))
  const beyond=strong.filter(f=>f.outside>rule.crop)
  if(strong.length&&beyond.length*2>strong.length)add('crop',percentile(strong.map(f=>f.outside),.5),beyond[0].t)

  if(seeds?.length&&Math.max(...seeds)<rule.seed)add('seed',Math.max(...seeds))
  if(cost){
    if(cost.gpu>rule.gpu||cost.calls>rule.calls)add('heavy',cost.gpu??cost.calls)
    if(cost.ready>rule.ready)add('slow',cost.ready/1000)
  }
  return out
}

const weights={fault:100,warn:12,note:4}
// 100 without a finding. Good for sorting, not a measure of beauty.
export const score=findings=>Math.max(0,100-findings.reduce((sum,f)=>sum+weights[f.level],0))
