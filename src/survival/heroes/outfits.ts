import {attacks} from '../primary.js'

function school(spell,style,weapon,body,fabric,trim,light,drape,idle='idle_ready'){
  return {style,weapon,body,fabric,trim,light,drape,idle,cast:attacks[spell].clip}
}

export const OUTFITS={
  knight:{style:'knight',weapon:'sword',idle:'idle_ready',cast:'sword_thrust',
    body:'#eef2f8',fabric:'#a61d2f',trim:'#ecc050',light:'#ffbb4a',drape:2.9},
  mage:{style:'mage',weapon:'crystal_staff',idle:'mage_standoff_breath',cast:attacks.orb.clip,
    body:'#f2f5fb',fabric:'#203768',trim:'#55daff',light:'#15bfff',drape:-2.5},
  ranger:{style:'mage',weapon:'bow',idle:'bow_draw_release',cast:attacks.bolt.clip,
    body:'#dcf5ef',fabric:'#12564e',trim:'#66eed1',light:'#28ffcb',drape:-2.8},
  witch:{style:'archmage_dusk',weapon:'scythe',idle:'mage_standoff_breath',cast:attacks.aura.clip,
    body:'#333b4c',fabric:'#201d39',trim:'#b778fa',light:'#c46aff',drape:1.55},
  weaver:school('needles','archmage_ivory','wand','#e8f7ff','#29498b','#ffcf80','#70dfff',-1.6,'orbit_chant_poise'),
  shinobi:school('orbit','archmage_witch','dagger','#262d44','#123b49','#58f8ef','#10ffee',2.4),
  caller:school('lightning','archmage_dusk','spear','#454f7d','#1b3270','#a0ceff','#499cff',1.8,'mage_standoff_breath'),
  binder:school('beam','mage','crescent_staff','#adf6e5','#07585d','#ffd493','#33fbd8',-1.82,'mage_standoff_breath'),
  duelist:school('wave','archmage_ivory','katana','#f6e9ff','#703765','#ebacfc','#ee70ff',2.7),
  titan:school('meteor','archmage_dusk','hammer','#4d3c42','#752822','#f8955a','#ff510f',-2.37),
  warden:school('shield_parry','knight','shield','#fff5dc','#ba5e20','#ffe27d','#ffac19',1.3),
  breaker:school('furrows','knight','greatsword','#d9ecff','#135177','#94faff','#10cfff',-2.65),
  beekeeper:school('amber','mage','staff','#fce0a7','#86501d','#ffd065','#ffad25',-1.7,'mage_standoff_breath'),
  regent:school('moon_crown','archmage_dusk','wand','#332953','#39184c','#dfa5ff','#dc57ff',1.54,'mage_standoff_breath'),
  phantom:{hood:0x34407e,...school('moonstep','archmage_dusk','bow','#29395a','#26296a','#a7d6ff','#5caaff',-2.46,'bow_draw_release')}
}
