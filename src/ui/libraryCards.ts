import {catalogTerm} from '../i18n/catalogText.js'
import {formatNumber,t as msg} from '../i18n/runtime.js'
import {librarySummary} from './presetSummary.js'
import {contextTags} from '../catalog/contextFilters.js'
import {equipmentIcon} from './equipment.js'
import {references,collectionThemes,isNew} from '../catalog/groups.js'
import {icon,engraving} from './icons.js'
import {stillFor} from './thumbs.js'
import {emblems} from './libraryNavigation.js'
import {hexColor,translatedHtml as th} from './dom.js'

const equipmentActions=new Set(['melee','archery','guard','throw'])
// Encapsulated thumbnail lookup powered by thumbs.js (baked featured + on-demand IDB).
const preview=stillFor

export function createLibraryCards({btn,esc,artFor,exactId,sectionOf,collapsed}){
  function thumbnail(e,context?){
    const src=preview(e)
    if(src)return '<img loading="lazy" decoding="async" class="thumb" src="'+esc(src)+'" alt=""/>'
    const tags=context??contextTags(e)
    const gear=equipmentActions.has(tags.action)
    const fallback=gear?equipmentIcon(tags.weapon):engraving(emblems[e.kind]||artFor(e))
    return '<span class="thumb mark" style="--color0:'+hexColor(e.colors[0])+';--color1:'+hexColor(e.colors[1])+';--color2:'+hexColor(e.colors[2])+'">'+fallback+'</span>'
  }
  function collectionRows(matching,browse){
    const bySeries=new Map()
    for(const e of matching){
      if(!bySeries.has(e.kind))bySeries.set(e.kind,[])
      bySeries.get(e.kind).push(e)
    }
    const rows=collectionThemes.map(([key,title,kinds])=>{
      let shown=0
      const children=kinds.map(kind=>{
        const set=bySeries.get(kind)
        if(!set?.length)return ''
        shown+=set.length
        const [,name,sub]=references.find(([k])=>k===kind).map(catalogTerm)
        const rep=set.find(preview)||set[0]
        const info='<span class="entry"><b>'+esc(name)+'</b><small>'+esc(sub)+'</small></span>'
        return btn('series:'+kind,thumbnail(rep)+info+'<strong>'+set.length+'</strong>',name+' · '+sub+' · '+set.length,'listRow shelf','data-rep-id="'+rep.id+'"')
      }).join('')
      if(!shown)return ''
      return '<details class="seriesTheme" data-theme="'+esc(key)+'" '+(!collapsed.has(key)||browse.theme===key?'open':'')+'><summary>'+
        icon('chevron')+'<b>'+esc(catalogTerm(title))+'</b><span>'+shown+'</span></summary><div>'+children+'</div></details>'
    })
    return rows.join('')
  }
  function cardInner(e,fav,span){
    const {title,desc,variants:n,tax:t,type,count,parts,impact:impactTime,tags,tool}=librarySummary(e,span)
    const many=n>1
    const short=many&&!exactId()?title.split(' · ')[0].replace(/ ×\d+$/,''):title
    const stamp=isNew(e)?`<span class="fresh">${th('library.new')}</span>`:''
    const variants=count?msg('library.shotsRange'):''
    const impact=impactTime==null?'':'<span class="cueAt">'+icon('focus')+`${msg('library.impact')} `+impactTime+'</span>'
    const part=sectionOf(e)
    const parent=part?.title??catalogTerm(e.influence??t.collection)
    const partPill='<span class="partPill" data-expand-graph="'+e.id+'" title="'+th('library.expandGraph',{count:parts})+'">'+
      icon('layers')+(many?th('library.variantCount',{count:n},n)+' · ':'')+th('library.layerCount',{count:parts},parts)+'</span>'
    const creativePill='<span class="creativePill" data-open-creative="'+e.id+'" title="'+th('library.openCreative',{id:e.id})+'">'+icon('wand')+th('common.creative')+'</span>'
    const meta='<span class="entryKicker">#'+e.id+'<span>· '+esc(parent)+'</span>'+partPill+creativePill+stamp+(fav.has(e.id)?icon('star',true):'')+'</span>'
    const hues='<span class="hues">'+e.colors.map(x=>'<i style="background:'+hexColor(x)+'"></i>').join('')+'</span>'
    const line=[tool,catalogTerm(t.element),type==='still'?msg('navigation.static'):msg('common.timeSeconds',{time:formatNumber(span,1,1)}),e.loop?msg('navigation.loop'):'',variants]
    const time='<span class="dataLine">'+icon(e.loop?'repeat':'play')+esc(line.filter(Boolean).join(' · '))+impact+hues+'</span>'
    const entry='<span class="entry">'+meta+'<b>'+esc(short)+'</b><span class="small brief">'+esc(desc)+'</span>'+time+'</span>'
    return {html:thumbnail(e,tags)+entry,tip:title+' · '+desc+' · '+catalogTerm(e.influence||t.collection)+' · '+t.summary.split(' · ').map(catalogTerm).join(' · ')}
  }

  return {thumbnail,cardInner,collectionRows}
}
