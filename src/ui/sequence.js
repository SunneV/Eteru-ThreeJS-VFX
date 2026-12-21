import {escapeHtml as esc} from './dom.js'
import {label,t} from '../i18n/runtime.js'
import {onRoll} from '../engine/retime.js'
import {byId} from '../catalog/collection.js'
import {names,timecode} from '../i18n/lang.js'

// A family keeps all 40 searchable IDs. The two selectors make the 8 × 5
// motion groups available without leaving the inspection view.
const motifs={
  judgment:'Sun|Frost|Storm|Eclipse|Nature|Cathedral|Fire|Tide',
  bolide:'Iron core|Icy comets|Orbit pairs|Singularities|Fragmentation|Satellites|Magnetic storms|Solar shards',
  siege:'Interception|Artillery|Mortars|Mirrors|Ballistas|Relays|Gates|Gravity',
  conflux:'Opposing flows|Ice and lava|Lightning and basalt|Cyclones|Plasma streams|Roots|Crystals|Cosmos',
  fracture:'Rifts|Accretion|Time stop|Tunnels|Cosmic eyes|Gate volleys|Mirrors|Blooms'
}
export function sequencePickers(s,select){
  const groups=motifs[s.kind]
  if(!groups)return ''
  const base=s.id-s.variant,row=Math.floor(s.variant/5),col=s.variant%5
  const labels=groups.split('|').map(value=>label('timeline',value))
  const rows=Object.fromEntries(labels.map((label,i)=>[base+i*5+col,label]))
  const items=[0,1,2,3,4].map(i=>byId.get(base+row*5+i)).filter(Boolean)
  const variants=Object.fromEntries(items.map(e=>[e.id,names(e)[0]]))
  return select('sequenceGroup',t('timeline.motif'),rows,s.id)+
    select('sequenceID',t('library.sequence'),variants,s.id)+
    '<p class="hint">'+esc(names(s)[1])+'</p><div class="cuePair">'+
    [['launch',t('timeline.launch')],['hit',t('library.impact')]].map(([k,label])=>
      '<button class="action" data-act="cue:'+k+'">'+label+' <b data-cue="'+k+'">'+timecode(s.duration*onRoll(s,s.cine[k])/(s.rate*s.energy))+'</b></button>').join('')+'</div>'
}
