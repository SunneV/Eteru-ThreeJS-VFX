// Roblox mixes a picture with the scene in display space, and its tone curve
// darkens what is dim (both measured in Studio 0.751). A capture for linear
// blending loses its glow there. So each picture is drawn twice, with alpha and
// over black, and the matte shows over black what the editor shows.
const LIFT=11,AT=24
export const lifted=x=>x+LIFT*(x/AT)*Math.exp(1-x/AT)
// clear and black: RGBA8 with straight alpha, the same moment. Writes into clear.
export function matte(clear,black){
  for(let o=0;o<clear.length;o+=4){
    const cover=clear[o+3],most=Math.max(black[o],black[o+1],black[o+2])
    // The film grain of the editor is not light.
    if(!most||!cover&&most<6)continue
    const alpha=Math.max(cover,most),k=255/alpha
    clear[o]=black[o]*k+.5;clear[o+1]=black[o+1]*k+.5;clear[o+2]=black[o+2]*k+.5;clear[o+3]=alpha
  }
  return clear
}
// Gives a finished tile back what the tone curve will take. It comes last: a
// flake smaller than a pixel is bright in the capture and dim in the tile.
export function lift(data){
  for(let o=0;o<data.length;o+=4){
    const cover=data[o+3]
    if(!cover)continue
    const most=Math.max(data[o],data[o+1],data[o+2])*cover/255
    if(!most)continue
    const k=lifted(most)/most,alpha=Math.min(255,Math.max(cover,most*k)),c=k*cover/alpha
    data[o]=data[o]*c+.5;data[o+1]=data[o+1]*c+.5;data[o+2]=data[o+2]*c+.5;data[o+3]=alpha+.5
  }
  return data
}

// Compensate for bilinear filtering when a player magnifies a small
// flipbook frame. Neighbours contribute by coverage. Sharpen opacity
// separately so a fully transparent sample cannot tint a lit edge.
function sharpen(value,contrast){
  return Math.min(255,Math.max(0,Math.round(value+Math.max(-24,Math.min(24,.72*contrast)))))
}
export function sharpenTile(data,side,copy=new Uint8Array(data.length)){
  const stride=side*4
  copy.set(data)
  for(let y=1;y<side-1;y++)for(let x=1;x<side-1;x++){
    const i=y*stride+4*x,a=copy[i+3]
    if(!a)continue
    const l=copy[i-1],r=copy[i+7],u=copy[i-stride+3],d=copy[i+stride+3]
    const weight=l+r+u+d
    data[i+3]=sharpen(a,a-.25*weight)
    if(!weight)continue
    for(let k=i;k<i+3;k++){
      const mean=(l*copy[k-4]+r*copy[k+4]+u*copy[k-stride]+d*copy[k+stride])/weight
      data[k]=sharpen(copy[k],copy[k]-mean)
    }
  }
  return data
}
