import {names,timecode} from '../i18n/lang.js'
import {t} from '../i18n/runtime.js'
import {isNative} from '../export/ports/roblox/rules.js'
import {exportRange,setExportLabel,setExportTitle} from './exportMenu.js'

export const frameCount=count=>t('delivery.frames',{count},count)
const numbered=(list,unit)=>Object.fromEntries(list.map(n=>[n,unit(n)]))
const pixels=n=>n+' px'
const grid=n=>n+' × '+n+' · '+frameCount(n*n)

function formLabels({format,range,s,capture,doc,flat},captureName){
  const movie=format==='gif',fight=capture&&!doc
  const length=s.duration/(s.energy*s.rate)
  const fields:[key:string,label:string,choices:Record<string,string>,selected:string|number][]=movie?[
    ['width',t('delivery.width'),numbered([384,480,640,800,960],pixels),640],
    ['fps',t('delivery.frameRate'),numbered([12,15,20,24,30],rate=>t('delivery.fps',{rate})),20]
  ]:[
    ['target',t('delivery.engine'),{
      all:t('delivery.everyEngine'),bevy:t('delivery.bevy'),bevy018:t('delivery.legacyBevy'),
      godot:'Godot 4 · gdshader',unity:'Unity URP · ShaderLab',unreal:'Unreal Engine · HLSL',
      ...(flat?{}:{roblox3d:'Roblox · 3D'}),
      ...(!flat&&(!capture||doc)&&isNative(s,doc?.raw)?{phoenix:'Roblox · 3D · Phoenix (Luau)'}:{}),
      roblox:'Roblox · 2D'
    },'all'],
    ['columns',t('delivery.grid'),numbered([2,4,6,8,12,16],grid),8],
    ['size',t('delivery.tile'),numbered([128,192,256,320,384,512],pixels),384]
  ]
  if(!fight)fields.push(['view',t('common.camera'),{normal:t('delivery.fixed'),current:t('delivery.current')},movie?'current':'normal'])
  if(range)fields.push(['part',t('delivery.part'),{all:t('delivery.cycle'),ab:exportRange(length,range)},'ab'])
  const checks:[key:string,label:string,on:boolean][]=[['loop',t('delivery.loop'),movie||s.loop||!!range]]
  if(!fight)checks.push(movie?['alpha',t('delivery.transparent'),s.mood==='none']:['blend',t('delivery.blend'),s.style!=='toon'])
  const name=capture?captureName(capture,doc):'#'+s.id+' · '+names(s)[0]
  return {
    fields,checks,summary:name+' · '+timecode(length),
    title:movie?t('delivery.gif'):t('delivery.shaders'),
    action:movie?t('delivery.saveGif'):t('delivery.saveZip'),
    info:fight?t('delivery.fightInfo'):movie?t('delivery.gifInfo'):t('delivery.shaderInfo')
  }
}

export function deliveryForm({btn,icon,esc,showModal,dialog,captureName=capture=>capture.name}){
  const field=([key,label,menu,selected])=>'<label><span>'+esc(label)+'</span><select data-output="'+key+'">'+
    Object.entries(menu).map(([v,name])=>'<option value="'+v+'" '+(String(selected)===v?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>'
  const tick=([key,label,on])=>'<label class="outTick"><input type="checkbox" data-output="'+key+'" '+(on?'checked':'')+'><span>'+esc(label)+'</span></label>'
  function show(active){
    const {fields,checks,summary,title,action,info}=formLabels(active,captureName)
    showModal('delivery',title,active.format==='gif'?'film':'cube',
      '<div class="outSummary">'+esc(summary)+'</div><div class="outGrid">'+fields.map(field).join('')+
      '</div><div class="outRow">'+checks.map(tick).join('')+'</div>'+
      '<div id="outBudget" role="status"></div><p class="hint">'+esc(info)+'</p>'+
      (active.flat?'<p class="hint">'+esc(t('delivery.canvas'))+'</p>':'')+
      '<div class="outFoot">'+btn('export',icon('left')+'<span>'+esc(t('common.back'))+'</span>',t('delivery.back'),'action')+
      btn('bake',icon('download')+'<span>'+esc(action)+'</span>',action,'action green')+'</div>')
  }
  function localize(active){
    const {fields,checks,summary,title,action,info}=formLabels(active,captureName)
    setExportTitle(dialog,title)
    dialog.querySelector('.outSummary').textContent=summary
    for(const [key,label,menu] of [...fields,...checks]){
      const input=dialog.querySelector('[data-output="'+key+'"]')
      input.parentElement.querySelector('span').textContent=label
      for(const option of input.querySelectorAll('option'))option.textContent=menu[option.value]
    }
    const hints=dialog.querySelectorAll('.hint')
    hints[0].textContent=info
    if(active.flat)hints[1].textContent=t('delivery.canvas')
    setExportLabel(dialog.querySelector('[data-act="export"]'),'span',t('common.back'),t('delivery.back'))
    setExportLabel(dialog.querySelector('[data-act="bake"]'),'span',action)
  }
  return {show,localize}
}
