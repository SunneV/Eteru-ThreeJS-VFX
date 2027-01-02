import {translatedHtml as th,escapeHtml} from './dom.js'
import {t as msg} from '../i18n/runtime.js'
import {readWardChoices,wardChoices} from '../core/wardModes.js'
import {forms} from '../core/forms.js'
import {isPalette} from '../core/color.js'
import {controlsOf} from '../core/registry.js'
import {versionOf,versionsOf,withVersion} from '../catalog/versions.js'

const channels={petals:'colors',leaves:'leafPalette',aura:'auraPalette'}
// Numbers between 0 and 1 that belong to a link when the effect has them.
const shares=['spread','veil']
const same=(a,b)=>a?.join()===b?.join()
const bouquet=s=>controlsOf(s).bouquet?.(s)

export function restorePalettes(s,data){
  if(isPalette(data.colors))s.colors=[...data.colors]
  if(!bouquet(s))return
  for(const key of ['leafPalette','auraPalette'])if(isPalette(data[key]))s[key]=[...data[key]]
  if(typeof data.roseIce==='boolean')s.roseIce=data.roseIce
}

export function readVariation(s,params){
  const version=Number(params.get('v'))
  if(versionsOf(s.id).includes(version)){
    delete s.form
    Object.assign(s,withVersion(s,version))
  }
  readWardChoices(s,Object.fromEntries(params))
  for(const key of shares){
    const value=params.get(key)
    if(Number.isFinite(s[key])&&value?.trim()&&Number.isFinite(+value))s[key]=Math.min(1,Math.max(0,+value))
  }
  const seed=params.get('seed')
  if(/^\d{1,10}$/.test(seed)&&Number(seed)<=4294967295)s.seed=Number(seed)
  const themes=bouquet(s)?.themes
  if(!themes)return
  const theme=params.get('theme')
  if(Object.hasOwn(themes,theme))restorePalettes(s,themes[theme])
  for(const [name,key] of Object.entries(channels)){
    const value=params.get(name)
    if(!value)continue
    if(Object.hasOwn(themes,value))s[key]=[...themes[value][key]]
    else{
      const colors=value.split(',').map(hex=>'#'+hex)
      if(isPalette(colors))s[key]=colors
    }
  }
  if(['ice','fire'].includes(params.get('flame')))s.roseIce=params.get('flame')==='ice'
}

export function variationLink(s,base,keep=false){
  const url=new URL(base),p=url.searchParams
  if(!keep){url.search='';url.hash=''}
  for(const key of ['theme','flame',...Object.keys(channels),'mode','v'])p.delete(key)
  p.set('fx',s.id)
  if(versionsOf(s.id).length>1)p.set('v',versionOf(s))
  p.set('seed',String(s.seed>>>0))
  p.set('view',s.viewMode)
  p.set('repeat',s.repeat?'1':'0')
  for(const [name,value,defaultValue] of [['style',s.style,'cinematic'],['scene',s.mood,'night'],['lod',s.lod,'auto']]){
    if(value&&value!==defaultValue)p.set(name,value)
    else p.delete(name)
  }
  if(s.shieldMode)p.set('mode',s.shieldMode)
  for(const key of Object.keys(wardChoices)){
    if(s[key])p.set(key,s[key])
    else p.delete(key)
  }
  for(const key of shares){
    if(Number.isFinite(s[key]))p.set(key,s[key])
    else p.delete(key)
  }
  const themes=bouquet(s)?.themes
  if(themes){
    const choices=Object.entries<Record<string,unknown>>(themes)
    const full=choices.find(([,t])=>Object.values(channels).every(k=>same(t[k],s[k]))&&t.roseIce===s.roseIce)
    if(full){
      if(full[0]!=='carmine')p.set('theme',full[0])
    }else{
      for(const [name,key] of Object.entries(channels)){
        const preset=choices.find(([,t])=>same(t[key],s[key]))?.[0]
        if(preset!=='carmine')p.set(name,preset??s[key].map(c=>c.slice(1)).join(','))
      }
      if(s.roseIce)p.set('flame','ice')
    }
  }
  return url.href
}

export function syncVariation(s){
  if(typeof location==='undefined'||typeof history==='undefined')return
  const url=new URL(location.href)
  if(url.hash||['creative','combat','review','doc','project','sceneDoc','actors'].some(k=>url.searchParams.has(k)))return
  const link=variationLink(s,url,true)
  if(link!==url.href)history.replaceState(history.state,'',link)
}

// The aspects a form declares, for example "layout (4 versions)".
function seedPlan(s){
  const plan=forms[s.form]??controlsOf(s).seedPlan?.(s)
  if(!plan)return ''
  const list=Object.entries(plan).map(([key,value])=>{
    const label=msg('seedPlan.'+key)
    return Array.isArray(value)?msg('seedPlan.counts',{label,min:value[0],max:value[1]}):
      value===true?label:msg('seedPlan.versions',{label,count:value})
  })
  return '<p class="hint seedPlan"><b>'+th('seedPlan.title')+'</b> '+list.map(escapeHtml).join(' · ')+'</p>'
}

export function variationInfo(s){
  const b=bouquet(s)
  const stats=b?.stats
  return seedPlan(s)+'<p class="hint">'+(stats?stats.roses+' roses · '+stats.petals+' petals · '+stats.leaves+
    ` ${th('controls.leaves')}<br>${th('controls.text384StructuralCombinationsBeforePlacement')}<br>`:'')+`${th('controls.text4294967296SeedValues')}</p>`
}

const title=k=>k.charAt(0).toUpperCase()+k.slice(1)
export function roseEditor(s,btn,standard){
  const b=bouquet(s)
  if(!b)return standard
  const choices=Object.entries(b.themes)
  const row=(key,label,labels)=>{
    const swatches=choices.map(([name,t])=>btn('rosePart:'+key+':'+name,
      t[key].map(c=>'<i style="background:'+c+'"></i>').join(''),label+' · '+title(name))).join('')
    const pickers=s[key].map((c,i)=>'<label><input type="color" aria-label="'+label+' '+labels[i]+
      '" data-rose="'+key+'" data-index="'+i+'" value="'+c+'">'+labels[i]+'</label>').join('')
    return '<section class="paletteKit"><b>'+label+'</b><div class="palettePresets">'+swatches+
      '</div><div class="channels" style="--channels:3">'+pickers+'</div></section>'
  }
  return `<b>${th('controls.wholeBouquet')}</b><div class="grid">`+choices.map(([name])=>btn('roseTheme:'+name,title(name),
    `${msg('common.apply')} `+name+` ${msg('controls.toAllMaterials')}`,'seg')).join('')+'</div>'+
    row('colors',msg('controls.petals'),[msg('controls.shadow'),msg('controls.body'),msg('controls.edge')])+
    `<details><summary>${th('controls.petalColorWheel')}</summary>`+standard+'</details>'+
    row('leafPalette',msg('controls.leavesAndStems'),[msg('controls.shadow'),msg('controls.body'),msg('controls.veins')])+
    row('auraPalette',msg('controls.flameAndTrails'),[msg('controls.sparks'),msg('controls.flame'),msg('controls.glow')])+
    '<div class="grid">'+['fire','ice'].map(name=>btn('roseFlame:'+name,title(name),title(name)+' motion',
      'seg'+(s.roseIce===(name==='ice')?' active':''),'aria-pressed="'+(s.roseIce===(name==='ice'))+'"')).join('')+'</div>'+
    btn('variationLink',msg('controls.copyVariationLink'),msg('controls.copySeedAndAllThreePalettes'),'action')
}

export function roseSelection(s,action,k,v){
  const themes=bouquet(s)?.themes
  if(!themes)return null
  if(action==='roseTheme'&&Object.hasOwn(themes,k))return structuredClone(themes[k])
  if(action==='roseFlame')return {roseIce:k==='ice'}
  if(action==='rosePart'&&Object.values(channels).includes(k)&&Object.hasOwn(themes,v)){
    return {[k]:[...themes[v][k]],...(k==='auraPalette'?{roseIce:themes[v].roseIce}:{})}
  }
  return null
}
