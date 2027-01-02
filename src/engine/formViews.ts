// Where the camera stands for a form that needs more than the usual stage:
// matter that falls from high up, or a sequence that is told in shots. Keys
// are [phase, eye, aim, lens]; one key is a still picture. A lens is an angle
// in degrees, 37 unless a key says more.
// Keys in seconds of a take, with a way that never stops at one of them.
const seconds=(take,keys)=>Object.assign(keys.map(([t,...k])=>[t/take,...k]),{flows:true})
// A picture this wide, as a share of its height, stays whole on a narrow screen.
const wide=(keys,fit=1.2)=>Object.assign(keys,{fit})
// Wings are met from close below while they open, walked round, and seen from
// the front when the heaviest stroke lands; the gust drives the eye back.
const wings=(high=0,far=1,fit=1.2)=>wide(seconds(1,([[0,[0,2.3,8.6],[0,2.2,0]],[.14,[-1.8,2.2,9.2],[0,2.4,0]],[.3,[-4.6,2.5,10.4],[0,2.7,0]],[.43,[-1.7,2.1,11.2],[0,2.9,0]],[.51,[.2,2,10.9],[0,2.9,0]],[.6,[1.7,2.1,12.2],[0,2.8,0]],[.78,[4.5,2.6,10.8],[0,2.7,0]],[1,[2.4,2.4,10.2],[0,2.5,0]]] as const)
  .map(([t,[x,y,z],[ax,ay,az]])=>[t,[x*far,y+high*.5*t,z*far],[ax,ay+high*Math.min(1,t*3),az]])),fit)
const round=wide(seconds(1,[[0,[-3.6,2.4,10.8],[0,2.7,0]],[.25,[-1.8,2.1,11.2],[0,2.8,0]],[.5,[2.2,2.1,11.4],[0,2.8,0]],[.75,[3.6,2.5,10.8],[0,2.7,0]],[1,[-3.6,2.4,10.8],[0,2.7,0]]]),1.4)
const views={
  searingPinions:wings(),crownwardFlight:wings(.9,1.12,.86),starBurial:wings(0,1.1,1.36),zenithWings:wings(.2),letterToTheSky:wings(0,1,.96),ashenStair:wings(0,1.12),flightAgainstTime:wings(0,1.06),
  endlessFlight:wings(0,1.08,1.36),stormFan:wings(),midnightPlume:wings(),moonMoth:wings(0,.94,.82),foundryPhoenix:wings(0,1.05),
  angelicWings:round,exilesTears:round,crystalLullaby:round,wingsOfFire:round,
  // It falls as a feather, rises, tears round the valley while the camera stands
  // still and wide, stops high above it, then the camera falls with it.
  phoenix:seconds(18.6,[[0,[0,4.4,15],[0,8.6,0]],[.9,[0,3,12.5],[0,5.2,0]],[1.7,[0,2,9.4],[0,1.3,0]],[2.5,[0,2.8,11.5],[0,1.8,0]],[3.2,[0,2.6,15.5],[0,4.2,0]],[4.4,[0,2.3,23],[0,7.4,0]],[5.3,[0,2,29.5],[0,8.4,0]],
    [6.2,[0,2.1,33.4],[0,10,-1],47],[7.4,[0,2.6,33.4],[0,15.6,-4],55],[8.7,[0,2.8,33.4],[0,16.2,-6],55],[9.1,[0,4,33.4],[0,15.8,-4],54],[9.6,[0,7.6,33.4],[0,17.2,-1],53],[10.1,[0,12,33.4],[0,22,-2.4],52],[10.6,[0,16.2,33.4],[0,26,-4],52],[11.4,[0,20,32],[0,28,-5],42],
    [12.1,[0,22.6,26],[0,28.4,-5],39],[12.7,[0,22.4,29],[0,27.4,-4.8],40],[13.2,[0,19,33.4],[0,23.6,-3.6],45],[13.6,[0,15.2,33.4],[0,19.6,-2.4],51],[14,[0,11.4,33.4],[0,15.4,-1.2],54],[14.4,[0,8.2,33.4],[0,11.8,0],55],[14.9,[0,6.2,33.4],[0,10.2,0],55],[15.5,[0,5.4,33.4],[0,9.8,0],54],[16.3,[0,4.4,29.4],[0,7.8,0],48],[17.2,[0,3.4,21.6],[0,5.6,0],41],[18,[0,3.6,16.2],[0,6.8,0]],[18.6,[0,4.4,15],[0,8.6,0]]])
}
export const viewedForms=Object.keys(views)
// The keys of one form in seconds of its take, for exporters.
export const viewKeys=(form,take)=>views[form]?.map(([at,...key])=>[at*take,...key])
const eased=u=>u*u*(3-2*u)
export const hasView=s=>!!s.form&&Object.hasOwn(views,s.form)&&s.viewMode!=='normal'&&s.main!==false
export function viewAt(s,phase){
  const keys=views[s.form],i=keys.findIndex(([at])=>at>phase),b=keys[i<0?keys.length-1:i],a=i>0?keys[i-1]:b
  const w=a===b?0:(phase-a[0])/(b[0]-a[0]),u=eased(w),o=i>1?keys[i-2]:a,c=keys[Math.min(keys.length-1,i<0?keys.length-1:i+1)]
  // The slope at a key is flat where the way turns round there, so it never overshoots.
  const slope=(p,q,r,k,j)=>{const x=(q[k][j]-p[k][j])/(q[0]-p[0]||1),y=(r[k][j]-q[k][j])/(r[0]-q[0]||1);return x*y>0?2*x*y/(x+y):0}
  const flow=(k,j,v,to)=>{const h=b[0]-a[0],m=slope(o,a,b,k,j)*h,n=slope(a,b,c,k,j)*h;return v+w*(m+w*(3*(to-v)-2*m-n+w*(m+n-2*(to-v))))}
  const mix=k=>a[k].map((v,j)=>keys.flows?flow(k,j,v,b[k][j]):v+(b[k][j]-v)*u)
  const eye=mix(1),aim=mix(2),angle=k=>k[3]??37,lens=angle(a)+(angle(b)-angle(a))*u
  return {eye,aim,lens,bank:0,rush:0,half:Math.hypot(...eye.map((v,j)=>v-aim[j]))*(lens===37?.334:Math.tan(lens*Math.PI/360)),fitLens:keys.fit??.6}
}
