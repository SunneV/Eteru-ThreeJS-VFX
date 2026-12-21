import {debut,records,species} from './bestiary.js'
import {ENEMIES} from './data.js'
import {renderIcon as icon} from './icons.js'
import {clock,number} from './info.js'
import {button,stat} from './markup.js'
import {castTime,moves,phases} from './patterns.js'

const tactics={
  bat:'Flies over walls. Keep it in front of you and cut across its path.',
  zombie:'Let it close in, then step sideways when the red line appears.',
  slime:'Splits into two smaller slimes on death. Keep a second strike ready or finish it with an ultimate.',
  mini_slime:'Faster than its parent. Draw both into the same swing.',
  skeleton:'Sidestep its thrust. Attack from the flank as it recovers.',
  cultist:'Fires from a distance. Break its line of sight behind a monument.',
  elite_skeleton:'Punish the long recovery after a missed rush. Stay clear of its sweeping arc.',
  elite_gargoyle:'Keep a dash ready. Once the landing circle locks, leave it and strike after impact.',
  elite_oracle:'Lead tracking bolts into solid cover. Finish the Oracle before its ward returns.',
  boss_count:'Save a dash for the tide. Move toward the teal gap before the expanding wave reaches you.'
}
const counters={
  chase:'Move across the pursuit path before contact.',
  lunge:'A short thrust along the marked line. Strafe as the line fills.',
  split:'Two smaller enemies emerge from the body. An ultimate prevents the split.',
  orb:'Step off the line or put a wall between you and the bolt.',
  charge:'A straight rush through the marked lane. Move sideways, then strike.',
  sweep:'Leave the circle before the shock lands. The sweep hits all sides.',
  fault:'Five eruptions travel down the line. Cross the line early.',
  dive:'The landing point stays fixed. Dash out before the wings fold.',
  fan:'Let the thorns spread apart. Pass between two bolts at a distance.',
  hunt:'Three bolts turn toward you. Lead them into a solid obstacle.',
  cage:'The outer ring erupts first. Leave through a gap before the centre explodes.',
  rain:'Five staggered impacts destroy cover. Follow a crater after it erupts.',
  tide:'Enter the teal gap or dash through the front. The final wave travels faster.'
}

function protection(e,ward){
  if(e.isBoss)return 'New guard at '+phases.slice(1).map(p=>Math.round(p.threshold*100)+'%').join(' and ')+' HP · '+phases.map(p=>p.ward).join(' / ')
  if(!ward)return ''
  return (ward.from?'Some from wave '+ward.from+' · ':'')+Math.round(100*ward.share)+'% HP as guard'+
    (ward.recharge?' · Reforms in '+ward.recharge+' s':'')
}

export function bookButton(save,run=null){
  const count=Object.values(records(save.bestiary,run)).filter(v=>!v.read).length
  return button('bestiary',icon('bestiary')+' Bestiary'+(run?' <kbd>B</kbd>':'')+
    (count?'<b title="New entries">'+count+'</b>':''),'svBookButton')
}

function roster(id,found){
  return species.map(key=>{
    const e=ENEMIES[key],record=found[key]
    return `<button class="svSpecies" data-do="species/${key}" aria-label="${e.name}" title="${e.name}" aria-pressed="${id===key}"
      style="--ink:${e.eyeColor}">${icon(key)}<span>${e.name}</span>
      ${record&&!record.read?'<em>New</em>':record?'<i></i>':''}</button>`
  }).join('')
}

export function fieldGuide(found,id,action,back){
  const e=ENEMIES[id],entry=debut(id),record=found[id]
  const guard=protection(e,entry.ward)
  const elite=e.isBoss?'Boss':e.isElite?'Elite':e.ranged?'Ranged':e.bodyType==='bat'?'Flying':'Melee'
  const first=entry.wave.index
  const sequence=entry.actions.includes(action)?action:null
  const time=castTime(sequence,e.isElite)
  const duration=sequence&&time?' · '+time+' s wind-up':''
  const attacks=entry.actions.map(key=>
    `<button data-do="demonstrate/${key}" aria-pressed="${sequence===key}">${icon('play')}${moves[key]}</button>`
  ).join('')
  const studied=Object.keys(found).length
  return `<section class="svBook" style="--ink:${e.eyeColor}" aria-label="Bestiary">
    <header>
      <h2>${icon('bestiary')} Bestiary</h2>
      <div class="svDiscovery"><b>${studied} / ${species.length}</b> encountered</div>
      ${button('closeBook',back+' <kbd>B</kbd>')}
    </header>
    <nav aria-label="Creatures" class="svBookIndex">${roster(id,found)}</nav>
    <div class="svWindow ${sequence?'svPlayback':''}">
      <div class="svBookStage">
        <small>${sequence?'Attack preview':'Specimen '+String(species.indexOf(id)+1).padStart(2,'0')}</small>
        <span>${sequence?moves[sequence]:'Drag to rotate'}</span>
      </div>
      ${sequence?button('demonstrate','Back to model','svToModel'):''}
    </div>
    <article>
      <div class="svIdentity"><small class="svTag">${elite} · Wave ${first} · ${clock(entry.time)}</small>
        <h2>${e.name}</h2></div>
      <div class="svBookStats" title="At first appearance">
        ${stat('Health',entry.hp)}${stat('Speed',number(entry.speed)+' m/s')}${stat('Damage',e.damage)}
      </div>
      ${guard?'<div class="svGuardNote">'+icon('shield_parry')+'<span>'+guard+'</span></div>':''}
      <section class="svTactics">
        <h4>Attacks</h4>
        <div class="svMoves">${attacks}</div>
        <div class="svCounter" aria-live="polite">
          <b>${sequence?moves[sequence]+duration:'How to fight'}</b>
          <p>${sequence?counters[sequence]:tactics[id]}</p>
        </div>
      </section>
      <footer>${stat('Encountered',record?.seen||0)}${stat('Defeated',record?.kills||0)}</footer>
    </article>
  </section>`
}
