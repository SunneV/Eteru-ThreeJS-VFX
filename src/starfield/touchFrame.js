import {clamp} from './tactics.js'

// Each side has a bar and a fixed allowance for the numeric readout.
export function meterHalfWidth(width,height,span=Infinity){
  const scale=(width<690||height<585)?.13:.074
  return Math.round(Math.min(width*scale,134,span*.5-55))+53
}

// Keep the full combat view on a desktop. On a touch device, the helm
// is fixed to the viewport and cannot move with the projected stern.
export function touchFrame(root,view,panel,helm,hand,tools,toast){
  const x=panel.right-root.left,y=view.top-root.top
  const right=view.right-root.left
  const top=helm.height?helm.top-root.top:view.bottom-root.top
  const thumb=hand.width?hand.top-root.top:top
  // The bars shrink with the viewport. Fit them beside the stick when
  // possible so the top half of a short phone still fits the target.
  const narrow=hand.width&&hand.left-panel.right<Math.min(270,meterHalfWidth(view.width,view.height)*2+6)
  const meters=Math.min(top,narrow?thumb:Infinity)-16
  // The thumb rests below the ship in portrait. Leave the low, empty
  // centre of the viewport for the grid, but stop the bars above fire.
  const bottom=helm.height?(narrow?(meters+top)*.5-12:meters-19):top
  const layout=labelLayout(x+5,y+5,right-5,helm.height?meters-15:bottom-3)
  for(const area of [hand,tools,toast]){
    if(!area?.width||!area.height)continue
    layout.block(area.left-root.left,area.top-root.top,area.width,area.height)
  }
  const beside=hand.width&&!narrow&&(!helm.height||right-x<480)
  const clearRight=beside?hand.left-root.left-8:right
  return {x,y,width:clearRight-x,height:Math.max(145,bottom-y),side:x,layout,meters,thumb}
}

// The six shield badges get first choice of space. Subsequent contacts
// use the nearest open line. Reuse the same rectangles until resize.
export function labelLayout(left,top,right,bottom){
  const items=[]
  let count=0,fixed=0
  function add(x,y,w,h){
    const r=items[count++]??={}
    r.left=x-w-4;r.right=x+w+4
    r.top=y-h-4;r.bottom=y+h+4
  }
  function block(x,y,w,h){
    add(x+w*.5,y+h*.5,w*.5,h*.5)
    fixed=count
  }
  function line(x,y,w,h,sign){
    for(let i=0;i<count;i++){
      const r=items[i]
      if(x+w<=r.left||x-w>=r.right||y+h<=r.top||y-h>=r.bottom)continue
      y=sign>0?Math.ceil(r.bottom+h):Math.floor(r.top-h)
      if(y-h<top||y+h>bottom)return NaN
      i=-1
    }
    return y
  }
  function nearest(x,y,w,h){
    const up=line(x,y,w,h,-1)
    const down=up===y?y:line(x,y,w,h,1)
    return !Number.isFinite(down)||y-up<=down-y?up:down
  }
  function place(out,x,y,w,h,sideways=false,reach=Infinity){
    if(right-left<2*w||bottom-top<2*h)return false
    x=clamp(x,left+w,right-w)
    y=clamp(y,top+h,bottom-h)
    let best=nearest(x,y,w,h)
    // Keep the lock beside an alert or a wing panel. On narrow screens
    // the free row often sits just under the alert and left of a badge.
    let at=x
    if(sideways&&(!Number.isFinite(best)||Math.abs(best-y)>22)){
      let score=Number.isFinite(best)?Math.abs(best-y):Infinity
      for(let i=0;i<count;i++){
        const area=items[i]
        for(let side=-1;side<=1;side+=2){
          const alt=side<0?area.left-w:area.right+w
          if(alt-w<left||alt+w>right)continue
          const row=nearest(alt,y,w,h)
          const cost=Math.abs(row-y)+.12*Math.abs(alt-x)
          if(cost<score){score=cost;at=alt;best=row}
        }
      }
    }
    if(!Number.isFinite(best)||Math.abs(best-y)>reach)return false
    out.x=at;out.y=best
    add(at,best,w,h)
    return true
  }
  return {begin(){count=fixed},block,place,add}
}
