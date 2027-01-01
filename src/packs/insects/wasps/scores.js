import {hornet,water} from '../hornet/score.js'

export const timetable={
  asianhornet:{land:1.762,lift:3.935,approach:5.887},
  yellowjacket:{land:2.079,lift:3.841,approach:5.406},
  paperwasp:{land:1.638,lift:4.378,approach:5.91}
}

// Near and far legs can tap in sequence, or drag together through a long bank.
const pass=(start,end)=>({start,end,duration:end-start})
export const contact={
  asianhornet:[pass(6.593,6.868),pass(6.636,6.912)],
  yellowjacket:[pass(6.374,6.546),pass(6.78,6.956)],
  paperwasp:[pass(7.016,7.89),pass(7.192,8.132)]
}

// Cut the distance to the water only after the hovering hornet has
// committed to the dive. On the way up the camera leads the first beat.
const ambush=[
  hornet.camera[0],
  [.099,[.8,4.76,8.85],[-1.06,3.137,-.36],44],
  [.158,[1.33,3.57,6.48],[-1.3,2.78,-.88],40],
  [.212,[.591,3.29,4.827],[-.936,2.39,-1.06],36],
  [.269,[1.67,3.54,4.681],[-.422,2.45,-.95],37],
  [.315,[.24,4.31,7.88],[-.41,3.175,-.49],45],
  [.356,[-1.51,4.93,8.12],[-.48,4.159,.16],44],
  [.411,[-.472,4.944,8.116],[-.684,3.927,.162],45],
  [.45,[-1.841,4.854,7.651],[-.637,3.83,.223],44],
  [.495,[1.32,4.259,8.019],[-.464,3.271,.155],44],
  [.529,[1.079,3.93,7.462],[-.164,2.063,.104],41],
  [.551,[1.193,4.043,7.581],[.279,2.341,.14],44],
  [.581,[1.378,4.952,8.317],[.623,3.878,.263],45],
  [.62,[1.493,5.178,8.642],[.918,4.257,.614],46],
  [.7,[1.12,4.64,8.86],[.17,3.646,.78],44],
  ...hornet.camera.slice(-4)
]
const dart=[
  ...hornet.camera.slice(0,2),
  [.166,[1.57,3.44,6.218],[-1.297,2.588,-.912],39],
  [.202,[1.728,3.009,4.627],[-1.15,2.317,-1.093],36],
  [.251,[2.619,3.237,3.59],[-.419,2.392,-.942],35],
  [.294,[1.173,3.955,6.981],[-.43,2.641,-.619],42],
  [.329,[-1.126,4.517,7.834],[-.24,3.485,.062],44],
  [.418,[-1.933,4.672,7.916],[-.885,3.462,-.16],44],
  [.48,[-.69,3.547,7.093],[-.611,2.262,.019],41],
  [.507,[-.147,3.209,6.804],[-.233,1.614,.101],41],
  [.543,[.268,3.627,6.989],[.519,1.792,.221],42],
  [.59,[1.08,4.438,8.384],[.888,2.846,.399],44],
  [.643,[1.16,4.561,8.442],[.576,3.38,.568],45],
  ...hornet.camera.slice(-5)
]

const arc=[
  ...hornet.camera.slice(0,2),
  [.143,[.514,3.736,6.821],[-1.29,2.949,-1.023],41],
  [.201,[-1.611,3.659,5.234],[-1.211,2.659,-1.113],38],
  [.268,[-1.329,3.204,5.113],[-.591,2.646,-.954],37],
  [.315,[.141,3.596,5.951],[-.539,2.661,-.873],41],
  [.353,[.839,4.216,7.966],[-.424,3.527,-.471],45],
  [.418,[-.663,4.933,8.083],[-.617,3.773,.106],45],
  [.482,[.239,4.779,8.289],[-.886,3.27,-.201],45],
  [.533,[1.956,4.214,7.751],[-.532,2.31,-.168],44],
  [.574,[2.372,4.303,7.245],[.031,2.008,.109],41],
  [.623,[1.372,4.031,7.273],[.76,2.293,.238],42],
  [.658,[.756,4.667,8.12],[1.008,3.16,.5],45],
  ...hornet.camera.slice(-5)
]
const camera={asianhornet:ambush,yellowjacket:dart,paperwasp:arc}

function study(wasp){
  const pair=contact[wasp.form],skim=pair[0].start,release=pair[1].end
  const {land,lift,approach}=timetable[wasp.form]
  return {
    ...wasp,element:'Nature',duration:hornet.duration,hit:skim,point:[-.89,water,0],
    echoes:[[land,.51,[-1.28,1.92,-1.06],'wave'],[lift,.54,[-.42,1.96,-1.05],'wave'],
      [pair[1].start,.64,[-.32,water,.19],'wave'],[release,.73,[.22,water,.19],'wave']],
    phases:[[0,'Bloom'],[.76,'Rise'],[land,'Gather'],[approach,'Charge'],[skim,'Impact'],[release,'Flight'],[11.29,'Dissolve']],
    seed:hornet.seed,sort:hornet.sort,mirror:1,fit:1.28,
    overview:[[1.02,5.1,10.06],[0,2.25,0],43],camera:camera[wasp.form]
  }
}

export const scores=[
  study({
    id:5201,form:'asianhornet',short:'Asian Hornet · Hover Strike',
    colors:['#191324','#f86d1e','#ffda67'],previewAt:6.751,
    name:'A dark hornet checks the air from a reed and hovers head-on above her reflection. Her yellow feet break the surface together and pull a spray of droplets into a steep climb.',
    keywords:'vespa velutina asian hornet yellow legs dark orange band water reed hover szerszen azjatycki zoltonogi zawis atak'
  }),
  study({
    id:5202,form:'yellowjacket',short:'German Yellowjacket · Double Tap',
    colors:['#141228','#f5a908','#fff461'],previewAt:6.851,
    name:'A yellowjacket wipes her antennae and races off a reed. She skips over the pond, dipping one foot and then the other into two separate bursts of spray.',
    keywords:'vespula germanica german yellowjacket wasp antennae grooming yellow black stripes water skip osa dachowa niemiecka czulki'
  }),
  study({
    id:5203,form:'paperwasp',short:'Paper Wasp · Curved Wake',
    colors:['#161329','#ea7524','#ffe05c'],previewAt:7.728,
    name:'A paper wasp slowly unfolds her wings, leaving long legs dangling beneath her. She banks through a low arc and draws two diverging curves across the pond.',
    keywords:'polistes dominula european paper wasp long legs waist water wakes curve klecanka rdzaworozna dlugie nogi zakret'
  })
]
