// Seconds in the authored take. Unretimed cues drive both dynamics and camera.
export const water=1.68
export const cues={
  strider:{gather:1.55,load:5.09,hit:5.85,brake:8.6,end:12},
  snowflea:{gather:1.4,load:4.09,leap:4.87,hit:6.2,hop:9.11,settle:9.91,end:12.5},
  caddisfly:{gather:1.76,load:5.59,pick:6.11,hit:7.35,end:13.5},
  stonefly:{gather:1.91,load:4.84,hit:6.3,slack:9.18,end:12.5}
}
function score(spec,keys){
  const {end,gather,load,hit}=cues[spec.form]
  const wide=[[.93,6.65,8.94],[0,1.8,0],41]
  return {...spec,element:'Nature',duration:end,hit,
    phases:[[0,'Bloom'],[.76,'Rise'],[gather,'Gather'],[load,'Charge'],[hit,'Impact'],[hit+.56,'Flight'],[end-1,'Dissolve']],
    seed:{count:[16,28],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
    sort:{type:'growth',role:'ambient'},fit:1.34,mirror:1,overview:wide,
    camera:[[0,...wide],...keys.map(([t,...k])=>[t/end,...k]),[1,...wide]]}
}

export const scores=[
  score({
    id:5212,form:'strider',short:'Water Strider · Twin Vortices',
    colors:['#080e20','#9c5324','#ffcb67'],previewAt:5.96,
    name:'A water strider presses its middle legs into the surface and sweeps them back. Two vortices trail the oars as the hind feet steer and brake.',
    keywords:'aquarius remigis water strider gerridae row oars dimples ripples reflection wake nartnik wiry wiosla tafla',
    point:[-.46,water,0],echoes:[[1.55,.47,[-1.95,water,.19],'wave'],[8.6,.65,[1.32,water,.52],'wave']]
  },[
    [.86,[-.67,5.17,5.81],[-1.79,1.96,.14],42],
    [1.73,[-1.34,7.36,5.1],[-1.58,1.91,.2],43],
    [2.91,[1.01,4.91,5.86],[-1.14,1.93,.11],41],
    [4.43,[1.637,3.173,5.06],[-.41,1.921,-.118],37],
    [5.45,[1.56,6.58,5.32],[-.4,1.92,-.2],43],
    [6.36,[.16,8.74,3.71],[.17,1.91,.068],43],
    [7.78,[-.96,6.47,5.61],[.92,1.93,.42],42],
    [8.97,[1.98,5.24,6.11],[1.14,1.87,.42],41],
    [10.26,[3.41,4.17,5.07],[1.29,1.96,.29],42],
    [11.41,[2.52,6.01,6.89],[1.31,1.9,-.08],42]
  ]),
  score({
    id:5218,form:'snowflea',short:'Snow Scorpionfly · Four Springs',
    colors:['#0d161a','#60432c','#ffbe58'],previewAt:6.37,
    name:'A snow scorpionfly folds four long legs and releases them together. She lands in loose snow and leaves a fan of crystals around the new tracks.',
    keywords:'boreus hyemalis snow flea snow scorpionfly mecopteran spring leap ice frost winter posniezek lodowcowy snieg skok',
    point:[.96,water,0],echoes:[[4.87,.71,[-1.27,water,0],'quake'],[9.91,.49,[1.93,water,-.22],'wave']]
  },[
    [.93,[-.44,4.16,5.81],[-1.95,2.37,.14],39],
    [2.31,[.52,3.91,4.93],[-1.69,2.38,.1],38],
    [3.84,[-1.78,4.49,4.47],[-1.27,2.39,0],39],
    [4.74,[-1.01,4.03,5.71],[-1.1,2.32,0],41],
    [5.48,[-.14,4.48,6.15],[-.14,3.73,.1],41],
    [6.23,[1.7,4.66,5.21],[.92,2.36,.22],40],
    [7.25,[2.78,3.91,4.89],[1.05,2.34,.22],39],
    [8.75,[1.59,4.57,5.27],[1.29,2.18,.03],39],
    [9.58,[.49,4.24,5.66],[1.61,2.89,-.14],40],
    [10.33,[1.37,4.53,5.01],[1.91,2.12,-.2],39],
    [11.84,[3.41,4.57,5.13],[2.12,2.01,-.2],39]
  ]),
  score({
    id:5219,form:'caddisfly',contactGain:.012,short:'Snailcase Caddisfly · Grains of Sand',
    colors:['#171324','#ae652f','#ffdf91'],previewAt:7.16,
    name:'A caddisfly larva braces its spiral case against the stream. It lifts two sand grains in turn and fastens them to the rim with silk.',
    keywords:'helicopsyche borealis snailcase caddisfly larva shell spiral underwater case stream sand grain chruscik larwa domek muszla piasek',
    point:[-.271,2.151,.224],echoes:[[3.48,.57,[-.59,water,0],'wave'],[6.11,.45,[.454,water,.173],'wave']]
  },[
    [.94,[.22,4.24,4.91],[-1.36,2.41,.04],40],
    [2.34,[-1.81,3.36,4.12],[-.99,2.36,.15],38],
    [3.78,[-.35,4.84,4.41],[-.967,2.35,.17],37],
    [5.32,[1.426,3.94,4.17],[-.39,2.34,0],39],
    [6.11,[1.78,3.33,3.94],[-.29,2.29,.06],38],
    [7.3,[-.34,4.19,4.17],[-.25,2.24,.11],39],
    [8.66,[-.11,3.87,4.57],[-.08,2.23,.14],38],
    [10.04,[-.77,4.68,4.56],[.34,2.27,-.11],39],
    [11.61,[1.72,4.16,4.89],[.82,2.29,-.23],39],
    [12.87,[2.62,4.37,5.47],[1.08,2.28,-.33],40]
  ]),
  score({
    id:5221,form:'stonefly',short:'Winter Stonefly · A Living Sail',
    colors:['#080e20','#38586c','#ffcf7e'],previewAt:6.58,
    name:'A winter stonefly holds her short wings upright to catch the wind. She sails across the surface and lowers the wings as her six wakes subside.',
    keywords:'allocapnia vivipara winter stonefly capniidae plecoptera sail breeze surface skimming wake water widelnica zagiel wiatr slizg',
    point:[-.39,water,-.11],echoes:[[2.29,.49,[-1.68,water,.22],'wave'],[9.18,.43,[1.69,water,-.26],'wave']]
  },[
    [.96,[-.34,4.18,5.27],[-1.89,2.04,.18],39],
    [2.09,[-1.57,5.46,4.49],[-1.75,2.18,.25],39],
    [3.38,[.34,4.24,4.77],[-1.52,2.11,.17],38],
    [4.99,[.69,3.35,4.42],[-1.52,2.14,.13],39],
    [6.22,[1.55,3.26,4.21],[-1.11,2.37,.13],39],
    [7.14,[.36,5.29,4.88],[-.32,2.27,.26],40],
    [8.45,[-1.35,5.5,4.64],[1.13,2.26,.39],40],
    [9.61,[1.62,4.43,4.8],[1.86,2.15,.31],39],
    [11.36,[3.89,3.83,5.09],[2.16,1.95,.19],39]
  ])
]
