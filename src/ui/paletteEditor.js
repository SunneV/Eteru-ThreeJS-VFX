import {t,label} from '../i18n/runtime.js'
import {roseEditor} from './variation.js'
import {listeners} from '../engine/listeners.js'
import {escapeHtml as esc,hexColor,translatedHtml as th} from './dom.js'
import {hueOf,harmonize,colorWheel,swatch,chords} from './color.js'

export const palettes=[['#ee3412','#ff9317','#fff6a1'],['#1259d2','#25c6ff','#deffff'],['#421896','#b556ff','#ffdbfc'],['#086151','#29df88','#fbffae'],['#af4335','#ff7196','#ffe8d9'],['#31343b','#9ca7b5','#fafaff']]
const names=['Fire','Ice','Arcane','Nature','Rose','Ash']
const modes={analog:'Analogous',complement:'Complementary',triad:'Triad',split:'Split complementary',mono:'Monochromatic'}
const radii=[37,53,24,10,45,17]
export function expandPalette(base,length){
  const [low,body,edge]=base
  return [low,body,edge,swatch(.975,.055,hueOf(edge)),swatch(.74,.16,hueOf(low)),swatch(.86,.167,hueOf(edge))].slice(0,length)
}
function pins(colors){
  return colors.map((c,i)=>'<i style="--spin:'+hueOf(c)+'deg;--shade:'+c+';--radius:'+radii[i]+'px"></i>').join('')
}
function chordIcon(key){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="9" opacity=".5"/>'+
    chords[key].map((deg,i)=>'<circle cx="12" cy="'+(key==='mono'?4+i*6:3)+'" r="2.45" fill="currentColor" transform="rotate('+deg+' 12 12)"/>').join('')+'</svg>'
}

export function paletteMarkup(colors,labels=[t('controls.shadow'),t('controls.midtone'),t('controls.highlight')],mode='analog'){
  colors=colors.map(hexColor)
  const angle=hueOf(colors[1])
  return '<section class="paletteKit"><div class="harmony"><div class="paletteDisk" style="background:'+colorWheel+'"><div class="palettePins">'+pins(colors)+'</div></div>'+
    '<div class="stack"><b data-harmony-label>'+esc(label('controls',modes[mode]))+'</b><div class="chords">'+
    Object.entries(modes).map(([k,name])=>'<button type="button" data-chord="'+k+'" title="'+esc(label('controls',name))+'" aria-label="'+esc(label('controls',name))+'" aria-pressed="'+(mode===k)+'">'+chordIcon(k)+'</button>').join('')+
    `</div><label>${th('controls.hue')} <output>`+angle+`°</output><input data-hue type="range" min="0" max="359" aria-label="${th('controls.hue')}" value="`+angle+'"></label></div></div>'+
    '<div class="gradientLine" style="background:linear-gradient(to right,'+colors.join(',')+')"></div>'+
    '<div class="channels" style="--channels:'+colors.length+'">'+colors.map((c,i)=>'<label title="'+esc(labels[i])+'"><input type="color" aria-label="'+esc(labels[i])+'" data-channel="'+i+'" value="'+c+'">'+esc(labels[i])+'</label>').join('')+'</div>'+
    `<b>${th('controls.presetPalettes')}</b><div class="palettePresets">`+palettes.map((p,i)=>'<button type="button" data-act="palette:'+i+'" data-scheme="'+i+'" title="'+esc(label('controls',names[i]))+'" aria-label="'+esc(label('controls',names[i]))+'">'+p.map(c=>'<i style="background:'+c+'"></i>').join('')+'</button>').join('')+'</div></section>'
}

// Both workspaces preview a drag in place. Only one history entry is posted
// on release, even when the browser sends multiple color picker updates.
export function bindPalette(host,{read,preview,commit}){
  const events=listeners()
  let pointer=-1,mode='analog',start=null
  function apply(colors,hue=hueOf(colors[1])){
    const panel=host.querySelector('.paletteDisk')?.closest('.paletteKit')
    if(!panel)return
    start??=read()
    preview(colors)
    const holder=panel.querySelector('.palettePins')
    while(holder.childElementCount>colors.length)holder.lastElementChild.remove()
    colors.forEach((value,i)=>{
      const color=hexColor(value)
      let pin=holder.children[i]
      if(!pin){
        pin=holder.ownerDocument.createElement('i')
        holder.append(pin)
        pin.style.setProperty('--radius',radii[i]+'px')
      }
      pin.style.setProperty('--spin',hueOf(color)+'deg')
      pin.style.setProperty('--shade',color)
    })
    panel.querySelector('[data-hue]').value=hue
    panel.querySelector('output').textContent=hue+'°'
    panel.querySelector('.gradientLine').style.background='linear-gradient(to right,'+colors.join(',')+')'
    host.querySelectorAll('[data-rose="colors"]').forEach((el,i)=>{el.value=colors[i]})
    panel.querySelectorAll('[data-channel]').forEach((el,i)=>{if(el.value!==colors[i])el.value=colors[i]})
  }
  function end(){
    if(!start)return
    const before=start
    start=null
    if(before.some((v,i)=>v!==read()[i]))commit(before)
  }
  function hue(value){apply(expandPalette(harmonize(value,mode),read().length),value)}
  function angle(e){
    const r=host.querySelector('.paletteDisk').getBoundingClientRect()
    hue(Math.round(Math.atan2(e.clientX-r.x-r.width/2,r.y+r.height/2-e.clientY)*180/Math.PI+360)%360)
  }
  events.on(host,'pointerdown',e=>{
    const wheel=e.target.closest('.paletteDisk')
    if(!wheel||e.button!==0)return
    e.preventDefault();wheel.setPointerCapture(e.pointerId)
    pointer=e.pointerId
    angle(e)
  })
  events.on(host,'pointermove',e=>{if(pointer===e.pointerId)angle(e)})
  for(const name of ['pointerup','pointercancel','lostpointercapture'])events.on(host,name,e=>{
    if(e.pointerId===pointer){pointer=-1;end()}
  })
  events.on(host,'input',e=>{
    const el=e.target
    if(el.hasAttribute('data-hue'))hue(+el.value)
    if(el.hasAttribute('data-channel')){
      const next=read().slice()
      next[+el.dataset.channel]=el.value
      apply(next)
    }
  })
  events.on(host,'change',e=>{if(e.target.closest('.paletteKit'))end()})
  events.on(host,'click',e=>{
    const btn=e.target.closest('[data-scheme],[data-chord]')
    if(!btn)return
    if(btn.dataset.chord){
      mode=btn.dataset.chord
      const panel=btn.closest('.paletteKit')
      panel.querySelector('[data-harmony-label]').textContent=label('controls',modes[mode])
      panel.querySelectorAll('[data-chord]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
      hue(+panel.querySelector('[data-hue]').value)
    }else apply(expandPalette(palettes[+btn.dataset.scheme],read().length))
    end()
  })
  return {dispose:events.dispose,get mode(){return mode}}
}

export function colorPanel(state,btn,mode){
  return roseEditor(state,btn,paletteMarkup(state.colors,undefined,mode))
}
