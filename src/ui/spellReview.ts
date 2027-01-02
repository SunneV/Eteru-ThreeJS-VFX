import {t} from '../i18n/runtime.js'
import {effects,packKeyOf,keyOfId} from '../catalog/collection.js'

// Keep review notes separate from the renderer, undo stack and exported recipe.
const storage='eteru.shio.review.v1'
const reference='https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/'
const clips=['fire','ice','kitsunebi','akai-ito','moon','dragon','quake','star','koi']
export const studies=effects.filter(e=>packKeyOf(e)==='legends')
const cues:[number,string,string][]=[
  [.34,'fire','review.followTheHotEdgeOfTheSweep'],
  [.48,'iceWall','review.checkTheDepthOfTheFacetsAnd'],
  [.40,'kitsune','review.checkTheSilhouetteOfTheFanAnd'],
  [.47,'akaiIto','review.followOneStrandAsItPassesBehind'],
  [.58,'tsukuyomi','review.lookForACleanCutAndSpace'],
  [.53,'ryumon','review.followTheHeadThroughTheTurnAnd'],
  [.46,'kintsugiQuake','review.checkTheGoldSeamsBetweenTheSlabs'],
  [.26,'hoshiFall','review.watchTheStarStopAtContactAs'],
  [.46,'koiAscension','review.watchTheStaggeredLeapsBankedTurnsAnd']
]
const labels={pending:'review.pending',ok:'review.ok',revise:'review.revise'}
export function readReview(raw){
  if(raw?.format!==storage||!Array.isArray(raw.rows))throw Error(t('review.chooseAnEteruSpellReviewFile'))
  return studies.map(e=>{
    const row=raw.rows.find(r=>r?.key===keyOfId(e.id))
    if(!row||typeof row.status!=='string'||!Object.hasOwn(labels,row.status)||typeof row.note!=='string')throw Error(t('extraReview.invalidReview',{name:e.short}))
    return {key:row.key,id:e.id,name:e.short,status:row.status,note:row.note.slice(0,2000)}
  })
}
export function createSpellReview({root,choose,seek=undefined,replay=undefined,notify}){
  let rows=studies.map(e=>({key:keyOfId(e.id),id:e.id,name:e.short,status:'pending',note:''}))
  let current=-1,filter='all'
  try{
    const saved=localStorage.getItem(storage)
    if(saved)rows=readReview(JSON.parse(saved))
  }catch{notify(t('review.localReviewUnavailableUseSaveJsonTo'))}
  const find=q=>root.querySelector(q)
  const data=()=>JSON.stringify({format:storage,rows},null,2)
  function save(){
    try{localStorage.setItem(storage,data())}catch{notify(t('review.localStorageFullUseSaveJson'))}
  }
  const buttons=[]
  let empty,disposed=false
  function list(focus=true){
    const counts={pending:0,ok:0,revise:0}
    const host=find('.studyList')
    let cursor=host.firstElementChild,visible=0
    for(const [index,{name,status}] of rows.entries()){
      counts[status]++
      let button=buttons[index]
      if(filter!=='all'&&filter!==status){
        if(button){
          if(button===cursor)cursor=cursor.nextElementSibling
          button.remove()
        }
        continue
      }
      if(!button){
        button=buttons[index]=document.createElement('button')
        button.dataset.study=index
        button.append(document.createElement('small'),document.createElement('b'),document.createElement('span'))
        button.firstElementChild.textContent='0'+(index+1)
      }
      button.setAttribute('aria-pressed',String(index===current))
      button.children[1].textContent=name
      button.lastElementChild.dataset.status=status
      button.lastElementChild.textContent=t(labels[status])
      if(button===cursor)cursor=cursor.nextElementSibling
      else host.insertBefore(button,cursor)
      visible++
    }
    if(!visible){
      empty??=document.createElement('p')
      empty.textContent=t('review.noSpellsInThisFilter')
      host.append(empty)
    }else empty?.remove()
    find('output').textContent=(rows.length-counts.pending)+' / '+rows.length
    find('progress').value=rows.length-counts.pending
    root.querySelectorAll('option').forEach(o=>{
      if(o.value!=='all')o.textContent=t('extraReview.verdict',{status:t(labels[o.value]),count:counts[o.value]})
    })
    if(focus)find('[data-study][aria-pressed=true]')?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  }
  function show(index){
    current=index
    const e=studies[index],row=rows[index]
    const [,file,tip]=cues[e.variant]
    find('h3').textContent=row.name
    find('.studyTip').textContent=t(tip)
    find('[data-source]').href=reference+'src/vfx/chakraReal/'+file+'Real.ts'
    find('[data-clip]').href=reference+'media/'+clips[e.variant]+'.webp'
    find('textarea').value=row.note
    root.querySelectorAll('[data-vote]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vote===row.status)))
    list()
  }
  function localize(){
    if(disposed||!root.firstChild)return
    const text=(selector,id)=>{find(selector).textContent=t(id)}
    text('.studyHead strong','review.arcaneForms')
    text('[data-fold]',root.classList.contains('folded')?'review.expand':'review.fold')
    find('[data-close]').setAttribute('aria-label',t('review.closeReview'))
    find('select').setAttribute('aria-label',t('review.filterVerdicts'))
    text('option[value=all]','review.allSpells')
    text('[data-save]','review.saveJson')
    text('[data-load]','common.load')
    text('[data-clip]','review.original')
    text('[data-source]','review.code')
    text('[data-replay]','review.replay')
    text('[data-cue]','review.keyFrame')
    text('.studyTools [data-next]','review.nextOpen')
    text('[data-vote=ok]','review.ok2')
    text('[data-vote=revise]','review.revise')
    text('[data-vote=pending]','common.reset')
    text('.foldNext','library.next')
    const notes=find('textarea')
    notes.setAttribute('aria-label',t('review.reviewNotes'))
    notes.placeholder=t('review.whatShouldChange')
    if(current>=0){
      text('.studyTip',cues[studies[current].variant][2])
      list(false)
    }
  }
  function mount(){
    root.innerHTML=`
      <div class="studyHead"><strong></strong><output aria-live="polite"></output>
        <button data-fold aria-expanded="true"></button><button data-close>×</button></div>
      <progress max="${rows.length}"></progress>
      <div class="studyTools"><select>
        <option value="all"></option><option value="pending"></option><option value="ok"></option><option value="revise"></option>
      </select><button data-save></button><button data-load></button>
      <input type="file" accept=".json,application/json" hidden></div>
      <div class="studyList"></div>
      <div class="studyFocus"><h3></h3><a data-clip target="_blank" rel="noopener noreferrer"></a>
        <a data-source target="_blank" rel="noopener noreferrer"></a></div>
      <p class="studyTip"></p>
      <div class="studyTools"><button data-replay></button><button data-cue></button><button data-next></button></div>
      <div class="studyVotes"><button data-vote="ok"></button><button data-vote="revise"></button>
        <button data-vote="pending"></button><button class="foldNext" data-next></button></div>
      <textarea maxlength="2000" rows="2"></textarea>`
    localize()
    find('textarea').oninput=e=>{rows[current].note=e.target.value;save()}
    find('select').onchange=e=>{filter=e.target.value;list()}
    find('input').onchange=async e=>{
      const file=e.target.files[0]
      if(!file)return
      e.target.value=''
      try{
        const next=readReview(JSON.parse(await file.text()))
        if(disposed)return
        if(rows.some(r=>r.note||r.status!=='pending')&&!confirm(t('review.replaceYourCurrentSpellReviews')))return
        rows=next;save();show(current)
      }catch{notify(t('review.invalidReviewFileCurrentNotesKept'))}
    }
    root.onclick=e=>{
      const button=e.target.closest('button')
      if(!button)return
      const d=button.dataset
      if('fold' in d){
        const folded=root.classList.toggle('folded')
        button.textContent=folded?t('review.expand'):t('review.fold')
        button.setAttribute('aria-expanded',String(!folded))
      }
      if('study' in d)choose(rows[+d.study].id)
      if('vote' in d){rows[current].status=d.vote;save();show(current)}
      if('replay' in d)replay()
      if('cue' in d)seek(cues[studies[current].variant][0])
      if('close' in d)close()
      if('next' in d){
        const open=rows.slice(current+1).concat(rows.slice(0,current)).find(r=>r.status==='pending')
        if(open)choose(open.id)
        else notify(rows[current].status==='pending'?t('review.onlyThisSpellRemains'):t('review.allSpellsReviewed'))
      }
      if('load' in d)find('input').click()
      if('save' in d){
        const link=document.createElement('a')
        link.download='eteru-arcane-review.json'
        link.href=URL.createObjectURL(new Blob([data()],{type:'application/json'}))
        link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
      }
    }
  }
  function close(){root.hidden=true;document.body.classList.remove('reviewSpells')}
  function sync(id){
    if(root.hidden)return
    const index=rows.findIndex(r=>r.id===id)
    if(index<0)close()
    else if(index!==current)show(index)
  }
  function open(id){
    if(!root.firstChild){
      mount()
      if(globalThis.innerWidth<700)find('[data-fold]').click()
    }
    const index=rows.findIndex(r=>r.id===id)
    if(index<0){choose(rows.find(r=>r.status==='pending')?.id??rows[0].id);return}
    root.hidden=false
    document.body.classList.add('reviewSpells')
    show(index)
  }
  function dispose(){
    disposed=true
    root.onclick=null
    if(!root.firstChild)return
    find('textarea').oninput=find('select').onchange=find('input').onchange=null
  }
  return {open,close,sync,localize,dispose,cue:()=>seek(cues[studies[current].variant][0])}
}
