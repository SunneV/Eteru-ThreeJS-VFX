import {techniqueRows} from './spirit/techniques.js'

// Existing standalone tools use this positional entry point.
export function spiritTechniques(rows,palette,words,kind,cat,base,inspiration){
  return techniqueRows(rows,{palette,words,kind,category:cat,firstId:base,inspiration})
}

export function gestureWindows(r,fallback?){
  const score=(r.spiritScore||(fallback?fallback()[r.variant%100].spiritScore:'')).split(' ').filter(Boolean)
  return score.map((token,i)=>{
    const [,onset,shape,rotation]=token.match(/^(\d+)([a-z]+)([-+]\d+)?$/)
    const start=+onset*.01
    const next=i===score.length-1?1:+score[i+1].slice(0,2)*.01
    return {start,shape,rotation:Number(rotation)||0,span:Math.min(1-start,Math.max(.33,next-start+.2))}
  })
}
