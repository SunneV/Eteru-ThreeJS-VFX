import {tau,tint,smooth,mix,clamp,rgb} from './surface.js'

const {cos,sin,exp,log,sqrt,max,min,abs}=Math
const fold=x=>1-min(1,abs(2*x-1)*1.6),heap=x=>min(1,abs(2*x-1)*1.8)
const cloud=[.112,.132,.180],vapour=[.185,.215,.275],spray=[.30,.35,.42]
export const girth=y=>4.6+20*min(1.15,max(0,y/72))**1.9
export function axisAt(y,T,foot){
  const h=y/72,w=.35+.65*clamp(1-h)
  return [foot.x+(5.6*sin(h*2.9-T*.62)+2.6*sin(h*5.6-T*1.13+1))*w,
    foot.y+4.6*cos(h*2.5-T*.55)*w]
}

export function tornado(m,u,tier,grit){
  const {uStorm:storm,uFoot:foot,uGuest:guests,uT:T}=u
  const fire=tint(rgb(u.body),rgb(u.glow),.30),spark=tint(rgb(u.body2),rgb(u.glow2),.35)
  const tip=72*(1-storm.x*1.45),rise=34*smooth(.36,.8,storm.x),skirt=15*smooth(.40,.95,storm.x)
  const n=[11,14,18,24][tier],rows=[12,16,21,30][tier],folds=[4,5,7,10][tier]
  function point(c,y,r,a,color,l,opacity){
    const x=c[0]+r*cos(a),z=c[1]+r*sin(a)
    for(const g of guests)if(g.w>.1){
      const d=((x-g.x)**2+(y-g.y)**2+(z-g.z)**2)/(g.w*g.w)
      opacity*=1-.94*exp(-.6*d*d)
    }
    m.put(x,y,z,color,l,opacity*smooth(84,75,y)*smooth(0,1.2,y))
  }

  m.mark('funnel')
  m.band(rows,n)
  for(let j=0;j<rows;j++){
    const y=.6+83.4*(j/(rows-1))**1.22,c=axisAt(y,T,foot)
    const there=max(smooth(tip-1,tip+30,y),rise>.5?smooth(rise,rise*.15,y)*.8:0)
    const g=girth(y)*(1+.9*storm.z)*(.16+.84*sqrt(there)),wide=smooth(26,62,y)
    const spin=7.4*(1-exp(-y/34))+.55*log(1.2)
    for(let i=0;i<n;i++){
      const a=i*tau/n-spin*.62
      const one=a+spin,A=k=>grit(cos(one)*1.4,sin(one)*1.4,y*.030-T*.95,k)
      const two=a+.5*(A(2)-.5)+spin*1.25,off=3+.5*A(1)
      const B=k=>grit(cos(two)*3.49+off,sin(two)*3.49+off,y*.075-T*2.35+off,k)
      const edge=.98+.55*(A(1)-.5)+.34*(B(1)-.5)
      const q=.6*A(0)+.4*B(0),threads=mix(fold(q),heap(q),wide*.75)
      const own=.55*A(3)+.45*grit(cos(a-T*.5)*.8,sin(a-T*.5)*.8,y*.021-T*.35,1)
      const heat=smooth(.50,.36,own+.0026*y-.10*(1-smooth(0,18,y)))
      const cold=smooth(.50,.63,own+.0022*(y-20))
      const inner=tint(fire,spark,smooth(8,62,y)),bright=tint(inner,heat>cold?fire:spark,.78)
      const light=.22+.59*threads+.28*cos(a-2.42)
      const col=tint(vapour,bright,clamp(storm.y*(.31+.64*max(heat,cold))))
      const density=there*(1-storm.z*smooth(.15,.75,.6*A(2)+.4*B(2)+.4*storm.z))
      const veil=smooth(84,58,y)
      point(c,y,g*edge,a,col,.14+light*(.44+.74*storm.y),density*(.42+.54*threads)*veil)
    }
  }

  m.mark('cloud')
  m.band(folds,n)
  for(let j=0;j<folds;j++)for(let i=0;i<n;i++){
    const v=j/(folds-1),a=i*tau/n-.8*v,r=13+60*v,b=a+T*.22+26/(r+9)
    const g=grit(cos(b)*r*.042,3.8+T*.02,sin(b)*r*.042,2)
    const y=66+.10*r-26*exp(-r/17)-11*g*g+7*smooth(.64,1,v)
    const density=smooth(.02,.35,storm.x)*(1-storm.z)*(.55+.35*g)*smooth(1,.70,v)
    point(axisAt(y,T,foot),y,r,a,tint(cloud,spark,.22*storm.y*g),.22+.89*g,density)
  }

  m.mark('spray')
  m.band(folds,n)
  for(let j=0;j<folds;j++)for(let i=0;i<n;i++){
    const v=j/(folds-1),r=3.4+23*v,a=i*tau/n-v,b=a+T*.9+1.9*log(r*.12+.4)
    const g=grit(cos(b)*r*.085,sin(b)*r*.085,(r*.05-T*1.45)*1.25,1)
    const high=skirt*(.08+.92/(1+max(0,r/9-.75)**2*1.35))*(.58+.86*g*g)
    const y=.32+high*sin(Math.PI*v)
    point(axisAt(y,T,foot),y,r,a,tint(spray,fire,.13*storm.y),.58+.54*g,
      smooth(1,4,skirt)*(.44+.39*g)*smooth(1,.52,v)*(1-storm.z))
  }
}