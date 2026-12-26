// A vertical dreadnought. The two unequal spires share a transverse
// turbine. Open bays between the spines leave its rim in silhouette.
const black='#101720',iron='#27323c',slate='#414c54',titanium='#6c7477'
const copper='#84432d',ember='#d67032',ice='#81aec9'
const mirror=[-1,1]

function spire(d,side,small){
  const {lights,plate,loft,panel,nozzle}=d
  const y=side>0?1:-.88
  const p=(color,w,...xy)=>plate(color,[0,0,w*2],...xy.map(([x,h])=>[x,h*y,-w]))
  const step=(color,x,h,z,dx,dh,dz)=>panel(color,x,h*y,z,dx,dh,dz)
  p(black,.82,[-2.2,1.43],[.06,1.26],[1.75,2.4],[1.17,5.08],[-1.88,7.99],[-2.77,3.98])
  p(iron,.95,[-2.47,2.08],[-.05,1.9],[-.35,5.18],[-1.98,7.81],[-2.79,4.87])
  p(slate,.69,[-2.55,5.87],[-.69,5.47],[-1.82,8.34],[-2.03,8.25])
  p(iron,.37,[-2.02,6.64],[-.33,5.07],[1.72,4.81],[.14,6.13],[-2.17,8.51])
  p(black,.43,[.12,2.15],[1.15,1.65],[3.3,1.39],[2.65,2.71],[.09,4.76])
  p(titanium,.38,[.32,3.96],[2.66,2.36],[2.56,2.85],[.2,4.41])
  for(const s of mirror){
    const skin=(c,r,w,...xy)=>plate(c,[0,0,w*s],...xy.map(([x,h])=>[x,h*y,r*s]))
    skin(slate,.8,.25,[-1.81,2.73],[.87,2.1],[-.11,4.51],[-2.13,7.64])
    skin(black,.97,.15,[-1.33,3.28],[.77,2.49],[-.13,4.08],[-1.84,6.66])
    skin(iron,1.09,.12,[-1.31,3.19],[.71,2.47],[-.07,3.7],[-1.78,6.34])
    skin(copper,1.15,.12,[-1.38,4.08],[.02,2.78],[.45,2.63],[-1.65,5.28])
    skin(slate,.37,.31,[.54,2.02],[2.48,1.33],[3.12,1.55],[1.03,3.18])
    skin(iron,.63,.1,[1.05,2],[2.51,1.55],[2.76,1.54],[1.2,2.86])
    skin(iron,.21,.23,[-1.84,6.55],[.76,4.98],[1.69,4.88],[-2.13,8.28])
    skin(slate,.38,.14,[-1.55,6.8],[.71,5.4],[.88,5.37],[-1.77,7.63])
    lights.plate(ember,[0,0,.03*s],[.48,2.46*y,1.05*s],[-1.29,3.21*y,1.06*s],[-1.44,3.51*y,1.06*s])
    lights.panel(ice,-1.92,8.18*y,.51*s,.066,.075,.078)
    loft(iron,[-2.61,4.39*y,.81*s,.42,.49],[-1.69,4.96*y,1.14*s,.59,.56],[-.86,5.04*y,.99*s,.14,.27])
    nozzle(-2.87,4.44*y,s*.87,.32)
    if(small)continue
    for(let i=0;i<10;i++){
      const h=3.12+i*.306
      const x=-2.38+.09*i
      step(i%3?iron:slate,x,h,.97*s,.46,.188,.31)
      lights.panel(i%2?ember:ice,x-.027,h*y,1.139*s,.189,.032,.058)
      if(i<5)step(slate,.89+i*.31,2.23-.13*i,.721*s,.066,.64,.082)
    }
    for(let i=0;i<9;i++){
      const x=-1.24+.17*i,h=5.29-.233*i
      skin(i%2?slate:iron,1.1,.135,[x,h],[x+.28,h-.64],[x+.326,h-.6],[x+.061,h+.087])
      lights.panel(ice,x,h*y,1.253*s,.063,.029,.035)
    }
  }
  nozzle(-2.82,5.5*y,0,.38)
  step(iron,-2.16,7.82,0,.05,.97,.063)
  lights.panel(ember,-2.16,8.303*y,0,.059,.073,.065)
}

export function monolith(d,small){
  const {loft,panel,lights,nozzle}=d
  loft(black,[-3.14,0,0,1.44,1.09],[-1.87,0,0,2.39,1.25],[.52,0,0,1.83,.81],[1.07,0,0,1.4,.74])
  loft(iron,[-2.51,0,0,1.58,1.26],[-.14,0,0,1.3,1.59],[.98,0,0,.81,.94],[3.43,0,0,.27,.39])
  for(const s of mirror){
    spire(d,s,small)
    loft(slate,[-3.2,.88*s,0,.47,1.21],[-2.3,1.01*s,0,.62,1.31],[-1.61,.87*s,0,.41,1.18])
    loft(titanium,[.75,.41*s,0,.22,.71],[1.54,.41*s,0,.23,.61],[3.56,.19*s,0,.12,.26])
    panel(iron,-.29,0,s*1.35,1.5,1.34,.83)
    panel(slate,-.29,0,s*1.72,.91,.92,.19)
    lights.panel(ember,-.29,0,s*1.822,.69,.63,.069)
    for(const k of mirror){
      nozzle(-3.39,.86*s,.61*k,.41)
      lights.loft(ice,[.81,.06*k,.88*s,.034,.045],[3.41,.03*k,.42*s,.025,.039])
    }
  }
  nozzle(-3.45,0,0,.46)
  return d.finish()
}
