import {solarOrbits} from './solarOrbits.js'
import {orbitTracks} from './orbitTracks.js'
import {orrery} from './orrery.js'

// One clock and one set of positions for the drawing and its touch targets.
// Retain the phase across selections, contract changes and port visits.
export function navigationChart(scene,quality){
  let worlds,tracks,atlas,portrait,magnification,size,nodes,phase=0,stale=true
  function measure(element,root,frame){
    if(!element?.classList.contains('sf-atlas')){
      atlas=nodes=portrait=magnification=size=null
      worlds?.draw(null)
      tracks?.draw(null)
      return
    }
    atlas=element
    nodes=Array.from(element.querySelectorAll('.sf-waypoint'))
    const {width,height}=frame
    size={x:frame.left-root.left,y:frame.top-root.top,width,height}
    const globe=element.parentElement.querySelector('.sf-globe')
    const preview=globe?.getBoundingClientRect()
    magnification=globe?.querySelector('i')
    portrait=preview?.width?{
      x:preview.left-root.left+preview.width*.5,
      y:preview.top-root.top+preview.height*.5,
      r:Math.min(preview.width*.307,preview.height*.41)
    }:null
    worlds??=orrery(scene,quality)
    tracks??=orbitTracks(scene,nodes.length)
    stale=true
  }
  function draw(index,width,height,dt,paused){
    if(!atlas)return
    const moving=!paused&&!atlas.matches(':active,:focus-within')
    if(!stale&&(!moving||!dt))return
    if(moving)phase+=dt
    const chart=solarOrbits(size.width,size.height,phase)
    if(stale){
      if(portrait&&magnification)magnification.textContent='×'+(portrait.r/chart.bodies[index].r).toFixed(1)
      atlas.classList.toggle('sf-mini',chart.compact)
      atlas.style.setProperty('--caption',chart.font+'px')
    }
    for(const [i,body] of chart.bodies.entries()){
      const node=nodes[i],style=node.style
      if(stale){
        style.setProperty('--diameter',2*body.r+'px')
        style.setProperty('--hit',Math.max(chart.touch,2*body.r)+'px')
        style.setProperty('--caption-y',body.labelY-body.y+'px')
      }
      style.transform='translate3d('+body.x.toFixed(2)+'px,'+body.y.toFixed(2)+'px,0)'
      const offset=(body.labelX-body.x).toFixed(2)+'px'
      if(style.getPropertyValue('--caption-x')!==offset)style.setProperty('--caption-x',offset)
      body.x+=size.x
      body.y+=size.y
    }
    stale=false
    chart.sun.x+=size.x
    chart.sun.y+=size.y
    chart.selected=index
    chart.portrait=portrait
    tracks.draw(chart,width,height)
    worlds.draw(chart,width,height,phase)
  }
  function dispose(){
    tracks?.dispose()
    worlds?.dispose()
  }
  return {draw,measure,dispose}
}
