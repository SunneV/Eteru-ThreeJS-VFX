// Publication keys select the initial recipe. The renderer only reads its
// serializable inputs, so drafts and module exports need no catalog lookup.
export const reactions={
  dissolve:{key:'classic:disintegration',kind:'motes',label:'Surface dissolve',defaults:{subject:'actor'}},
  conduct:{key:'classic:charged-puddle',kind:'ripple',label:'Wet conduction',defaults:{wetPath:'island'}},
  freeze:{key:'classic:frozen-wave',kind:'wave',label:'Freezing front',defaults:{freezeAt:.5,freezeX:-.35}},
  cuts:{key:'classic:perfect-parry',kind:'nova',label:'Cut response',defaults:{guardSurface:'glass'}},
  shore:{key:'bolide:heart-of-the-asteroid',kind:'bolide',label:'Waterline',defaults:{shore:0}},
  drain:{key:'classic:mana-drain',kind:'trail',label:'Energy return',defaults:{transferSpeed:12}},
  bloom:{key:'classic:regrowth',kind:'vines',label:'Living tracks',defaults:{soil:'meadow'}}
}

export const reactionChoices={
  subject:{actor:'Actor',cloud:'Cloud'},
  wetPath:{island:'Island',strip:'Strip',split:'Split',dry:'Dry'},
  guardSurface:{glass:'Glass',steel:'Steel'},
  soil:{meadow:'Meadow',stone:'Stone',mixed:'Mixed'}
}
export const reactionRanges={
  shore:['Waterline',-1,1,.05,'%'],
  freezeAt:['Freeze time',.3,.7,.01,'%'],
  freezeX:['Contact across crest',-1,1,.05,'%'],
  transferSpeed:['Return speed',8,20,.5,' m/s']
}
export function readReactions(input,defaults){
  const out={}
  for(const [key,fallback] of Object.entries(defaults)){
    const raw=input[key],choices=reactionChoices[key]
    if(choices)out[key]=typeof raw==='string'&&Object.hasOwn(choices,raw)?raw:fallback
    else{
      const [,lo,hi]=reactionRanges[key]
      out[key]=raw!==''&&raw!=null&&Number.isFinite(+raw)?Math.max(lo,Math.min(hi,+raw)):fallback
    }
  }
  return out
}
