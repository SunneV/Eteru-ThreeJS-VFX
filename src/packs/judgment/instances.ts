import {instancedPlane} from '../../core/geometry/instanced.js'

const tau=Math.PI*2
const sizes=[590,160,590,164,43,21]

function batch(data,steps=1){
  return instancedPlane({width:1,height:1,segX:steps,count:data.length/4,attributes:{info:[data,4]}})
}

export function threads(order,detail,random){
  const dense=detail<=1
  const counts=[order*(dense?2:1),4,dense?13:7,dense?5:2,dense?28:12]
  const strips=new Float32Array(4*counts.reduce((sum,n)=>sum+Math.max(0,Math.ceil(n)),0))
  let cursor=0
  for(const [kind,count] of counts.entries()){
    for(let i=0;i<count;i++){
      strips[cursor++]=kind;strips[cursor++]=i
      strips[cursor++]=tau*i/count;strips[cursor++]=random(i+43*kind)
    }
  }
  return batch(strips,[160,112,72,48][detail])
}

export function particles(form,scale,random){
  const density=Math.min(1.6,Math.max(.15,scale))
  const counts=[1,1,1,form===4?1:0,...sizes.map((n,i)=>Math.ceil(n*(i<4?density:Math.min(1,density))))]
  const dustCount=counts[8]+counts[9]
  const sparkCount=counts.reduce((a,b)=>a+b,0)-dustCount
  const sparks=new Float32Array(4*sparkCount),dust=new Float32Array(4*dustCount)
  let cursor=0
  for(const [kind,count] of counts.entries()){
    if(kind===8)cursor=0
    const data=kind>=8?dust:sparks
    for(let i=0;i<count;i++){
      data[cursor++]=kind;data[cursor++]=tau*random(i+kind*671)
      data[cursor++]=random(i+73*kind+7);data[cursor++]=random(i+557*kind)
    }
  }
  return {dust:batch(dust),sparks:batch(sparks)}
}
