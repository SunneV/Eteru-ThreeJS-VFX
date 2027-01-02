import skillsText from '../i18n/en/survivalSkills.js'
// Traversal and damage progress independently. No movement tier alone
// harms enemies. Each impact keeps its own damage, reach and force rank.
export const DASH_POWERS={
  aftershock:{name:skillsText.aftershock,description:skillsText.aftershockDescription,
    minimum:2,maxRank:3,weight:33,range:2.68,damage:2.92,duration:.32,force:2.46},
  undertow:{name:skillsText.undertow,description:skillsText.undertowDescription,
    minimum:2,maxRank:3,weight:29,range:3.18,damage:1.95,duration:.35,force:.93,inward:true},
  longstep:{name:skillsText.longstep,description:skillsText.longstepDescription,
    minimum:2,maxRank:3,weight:24,distance:1.05},
  collapse:{name:skillsText.collapse,description:skillsText.collapseDescription,
    minimum:3,maxRank:2,weight:82,needs:['aftershock','undertow'],range:3.23,damage:3.41,duration:.33,force:2.78,delay:.47}
}

export function dashRank(run,id){
  return Math.min(DASH_POWERS[id].maxRank,Number(run.dashPowers?.[id])||0)
}

export function canLearnDashPower(run,id){
  const power=DASH_POWERS[id]
  return !!power&&run.dashLevel>=power.minimum&&dashRank(run,id)<power.maxRank&&
    (!power.needs||power.needs.every(key=>dashRank(run,key)))
}

interface Wave {
  rank:number
  range:number
  damage:number
  duration:number
  force:number
  inward:boolean
  delay:number
}
type DashWaves={extension?:number} & Partial<Record<Exclude<keyof typeof DASH_POWERS,'longstep'>,Wave>>

export function dashWaves(run,level):DashWaves{
  if(level<2||!run.dashPowers)return {}
  const {might,area}=run.stats
  const gate=level>=3
  const scale=Math.sqrt(area)*(gate?1.14:1)
  const power=might*(gate?1.19:1)
  const out:DashWaves={extension:dashRank(run,'longstep')*DASH_POWERS.longstep.distance}
  for(const [id,p] of Object.entries<import('../core/capabilities.js').VariantValue<typeof DASH_POWERS>>(DASH_POWERS)){
    if(!p.range||level<p.minimum||p.needs?.some(key=>!out[key]))continue
    const rank=dashRank(run,id)
    if(!rank)continue
    const n=rank-1
    out[id]={rank,range:(p.range+.43*n)*scale,damage:p.damage*power*(1+.53*n),
      duration:p.duration+.026*n,force:p.force*(1+.21*n),inward:!!p.inward,delay:p.delay??0}
  }
  return out
}
