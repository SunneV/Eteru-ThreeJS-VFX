import {spellSchedule} from '../events/flames.js'

// Both alphabets mirror the coordinates of the original score tables.
function alphabet(names){
  const codes='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
  return Object.fromEntries(names.split(' ').map((name,i)=>[codes[i],name]))
}
const prismGlyphs=alphabet('triangle flame crown pyramid jet wings eruption lattice spire river scoop rain crack flame sink peaks blaze spear hail cross shards split fan slash beam bolt spiral gem vortex shower spark horizon burst cube pillar dart helix iris cut ribbon cone wind snow edge lens stairs shatter slice jet rift flare shock')
const psycheGlyphs=alphabet('aura cube blast sink eye brush collapse arc ripple lift spiral knot wall quake orbit pulse fault repel rise tunnel bolt split pendulum cross fall deflect dome tower cloud well spark brush crack gravel quake wind helix gate launch coil halo nova cube drain pulse ribbon rift hail pool sigil dust orb')

const elements={Fire:'flame',Water:'wave',Air:'spiral',Earth:'rock',Ice:'ice',Lightning:'bolt',Shadow:'eclipse',Nature:'bloom',Metal:'sword',Cosmos:'meteor',Light:'wings'}
const schools={
  cataclysm:'nova throne meteor arsenal sink eclipse gate spiral crown dome shower helix pulse meteor coil wings beam orbit crater sun'.split(' '),
  frontier:'shield throw arc chain quake wind strike ice vine wings'.split(' '),
  elemental:'coil river wall crescent ice wave quake cube stone spear wind arc pulse flame bloom spiral bolt crown seed wings gale'.split(' '),
  empower:'bless aura rise seal sword armor orb wings shield trail eye lens'.split(' ')
}
const starts={gesture:[0,.14,.31,.57],mythos:[0,.155,.338,.579],pyre:[0,.126,.29,.531],ritual:[0,.185,.387,.627],babylon:[0,.13,.29,.49]}
const defaultStarts=[0,.12,.301,.54]
const timedSchools=new Set(['mythos','ritual','pyre'])
const accents=['cross','helix','rain','gate','shield','orbit','rise','bolt','pulse','wings']
const babylonLengths=[.77,.52,.53,.51]

// Interpret the authored cue track once per frame. An unscored school
// combines its element, family, accent and the final impact or heal.
export function spellCues(s,variant,cue){
  const k=s.kind
  if(s.cues||s.spiritScore||s.script){
    const script=k==='prism'?prismGlyphs:psycheGlyphs
    const program=s.cues||s.spiritScore||s.script
    program.split(' ').forEach((row,i)=>{
      if(s.cues){
        const [name,start,end]=row.split(':')
        cue(name,+start/100,+end/100,i)
      }else if(s.script){
        const action=script[row[0]]||'orb'
        const start=parseInt(row.slice(1),10)/100
        cue(action,start,start+.39,i)
      }else{
        const start=parseInt(row,10)/100
        cue(row.replace(/^\d+/,''),start,start+.39,i)
      }
    })
    return
  }
  let events=s.sequence||s.score
  if(typeof events==='string')events=events.split(' ')
  if(k==='babylon')events=[s.source,'gate',s.flight,s.impact]
  if(!Array.isArray(events)){
    const themes=Object.hasOwn(schools,k)?schools[k]:null
    if(themes){
      const token=elements[s.element]||'orb'
      const subject=themes[Math.floor(variant/10)%themes.length]
      events=[k==='empower'?'aura':token,subject,accents[variant%10],k==='empower'?'heal':'impact']
    }else events=[k]
  }
  const offsets=Object.hasOwn(starts,k)?starts[k]:defaultStarts
  const schedule=timedSchools.has(k)?spellSchedule(k):null
  events.forEach((names,i)=>{
    const start=offsets[i]??i/events.length
    const length=schedule?schedule[i]?.[1]??.445:k==='babylon'?babylonLengths[i]:
      events.length===1?1:s.loop?.56:i===events.length-1?1-start:.445
    const actions=String(names)
    if(actions.includes('+')){
      for(const name of actions.split('+'))cue(name,start,start+length,i)
    }else cue(actions,start,start+length,i)
  })
}
