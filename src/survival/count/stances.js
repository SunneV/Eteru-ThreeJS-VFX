// Poses in the Count's local space. The haft is oriented by azimuth,
// elevation and roll about its own axis. Keeping these as continuous
// angles lets the cutting edge wind all the way through a stroke.
export const rest={
  torso:[.04,-.09,.02],head:[.06,.02],right:[-.55,1.06,.28],left:[.5,1.14,.37],
  shaft:[-.87,1.08,2.77],wing:[0,0,0]
}
const approach={
  torso:[.17,-.28,.04],head:[.36,.2],right:[-.53,.98,.14],left:[.41,1.05,.44],
  shaft:[-1.97,.45,3.55],wing:[0,.39,0]
}
const beckon={
  torso:[.03,.22,-.06],head:[-.02,-.16],right:[-.59,1.15,.13],left:[.53,1.36,.63],
  shaft:[-.62,.93,4.12],wing:[.18,.24,.09]
}
const brace={
  torso:[.2,-.21,.04],head:[.23,.12],right:[-.38,.99,.47],left:[.33,1.21,.63],
  shaft:[-.72,.7,3.58],wing:[-.035,.38,.045]
}
const roar={
  torso:[-.13,.08,-.035],head:[-.26,-.04],right:[-.76,1.34,.09],left:[.76,1.45,.14],
  shaft:[-1.55,.65,2.19],wing:[.055,-.08,.14]
}
export const entrance={approach,beckon,brace,roar}

const coil={
  torso:[.08,-.65,.11],head:[.12,.15],right:[-.67,1.31,-.14],left:[.24,1.14,.66],
  shaft:[-1.9,.38,4.27],wing:[.14,.49,.08]
}
const reap={
  torso:[.17,.55,-.17],head:[.09,-.14],right:[.19,1.04,.71],left:[.6,1.28,-.04],
  shaft:[.78,-.13,5.83],wing:[-.17,-.52,.17]
}
const lift={
  torso:[-.1,-.28,.08],head:[-.14,.12],right:[-.41,1.66,.35],left:[.33,1.26,.59],
  shaft:[-.35,1.34,2.12],wing:[.39,.19,.12]
}
const plant={
  torso:[.34,.17,.04],head:[.26,-.1],right:[-.22,.875,.83],left:[.32,.93,.58],
  shaft:[.04,-.76,1.82],wing:[-.22,-.38,.13]
}
const point={
  torso:[.16,.19,-.07],head:[.15,-.15],right:[-.26,1.26,.65],left:[.47,1.13,.37],
  shaft:[.13,.07,2.74],wing:[-.22,-.14,.1]
}
const cross={
  torso:[-.05,.36,.19],head:[.14,-.27],right:[.25,1.04,.82],left:[-.27,1.4,.71],
  shaft:[.56,1.13,2.28],wing:[.32,.42,.13]
}
const split={
  torso:[.13,-.34,-.11],head:[.05,.15],right:[-.74,1.26,.52],left:[.64,1.07,.59],
  shaft:[-1.36,-.31,4.64],wing:[-.04,-.23,.24]
}
const draw={
  torso:[-.05,-.36,.04],head:[.1,.24],right:[-.53,1.2,.26],left:[.17,1.39,.65],
  shaft:[-1.23,.97,2.74],wing:[.13,.34,.06]
}
const fling={
  torso:[.22,-.4,.12],head:[.08,.16],right:[-.58,1.08,-.07],left:[.09,1.32,.84],
  shaft:[-2.18,.34,3.39],wing:[-.14,-.35,.15]
}
const stoop={
  torso:[.44,-.26,.08],head:[.21,.14],right:[-.61,1.05,.25],left:[.37,1.22,.69],
  shaft:[-2.57,.14,3.45],wing:[-.29,.68,-.08]
}

// Independent wind-ups and silhouettes are deliberate gameplay tells.
export const strikes={
  hunt:[draw,fling],charge:[coil,stoop],rain:[lift,point],fan:[draw,split],
  dive:[roar,plant],cage:[brace,fling],tide:[brace,roar],
  shears:[coil,reap],lattice:[cross,split],eclipse:[lift,plant]
}
