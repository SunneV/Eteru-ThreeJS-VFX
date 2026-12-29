import {travelGain} from '../../engine/impactMotion.js'

const mix=(a,b,u)=>a+(b-a)*u
function widest(mark,other){
  return Math.hypot(...other[1])>Math.hypot(...mark[1])?other:mark
}

// Keys store time as a fraction of the take. Camera motion can be reduced
// independently of the effect, down to a fixed, full-framing overview.
export function rail(records,forms){
  const marks=records.map(record=>({
    ...record,wide:record.overview?[0,...record.overview]:record.camera.reduce(widest),
    shot:forms[record.form].shot,plan:forms[record.form].plan
  }))
  let last,seed,sign
  function frame(s,p){
    const row=marks[s.variant]??marks[0]
    const {camera,fit=1,wide,shot,mirror}=row
    const k=s.viewMode==='normal'?0:Math.min(1,travelGain(s))
    const size=(s.spellReach??1)*(s.girth??1)
    let i=1
    while(i<camera.length-1&&p>camera[i][0])i++
    const a=camera[i-1],b=camera[i],x=Math.min(1,Math.max(0,(p-a[0])/(b[0]-a[0])))
    const u=x*x*(3-2*x)
    // Only the two output vectors and the result escape. Plans and the
    // widest key are independent of time, including playback in reverse.
    if(k>0&&(mirror||shot)&&(last!==row||seed!==s.seed)){
      sign=mirror?mirror*row.plan(s.seed).direction:1
      last=row
      seed=s.seed
    }
    const eye=[0,0,0],aim=[0,0,0]
    for(let j=0;j<3;j++){
      const side=j===0&&mirror&&k>0?sign:1
      eye[j]=mix(wide[1][j],side*mix(a[1][j],b[1][j],u),k)*size
      aim[j]=mix(wide[2][j],side*mix(a[2][j],b[2][j],u),k)*size
    }
    const lens=mix(wide[3],mix(a[3],b[3],u),k)
    const bank=k>0&&shot?shot(p*row.duration,eye,aim,k,sign,size):0
    const half=Math.hypot(eye[0]-aim[0],eye[1]-aim[1],eye[2]-aim[2])*Math.tan(lens*Math.PI/360)
    return {eye,aim,lens,fitLens:fit,bank,rush:0,half}
  }
  return {story:true,rail:true,frame,overview:s=>frame({...s,viewMode:'normal'},0),
    shots:s=>s.phases??[[0,'Gather']],cuts:()=>[]}
}
