// Translations of one label differ in length by half. A part that does not fit
// gets smaller letters, down to a size that still reads. When even those are
// too wide the words may break, and a part that stays too tall scrolls.
const STEP=.04,LEAST=.72,READABLE=9
const WIDE=['.svRoster h1','.svRoster .svFacts','.svItem .svFacts','.svEquip>span:not(.svInset)','.svRunActions','.svForge nav','.svItem h2',
  '.svActions','.svBookStats','.svIdentity','.svJournal nav','.svSummary nav','.svTallies','.svVerdict h2','.svAgain',
  '.svCompare','.svDraft .svRow','.svMenu','.svWelcome h1','.svStart','.svInstall ol']
const TALL=['.svRoster','.svLoadout','.svPanel:not(.svForge)','.svItem','.svBook>article','.svEarnings','.svCombatReport','.svPreview']

const wide=part=>[part,...part.querySelectorAll('*')].some(n=>
  n instanceof HTMLElement&&n.clientWidth>0&&n.scrollWidth>n.clientWidth+1)
const tall=part=>part.clientHeight>0&&part.scrollHeight>part.clientHeight+1

// The largest share of the designed size that fits, or 0 when none does.
export function share(fits,size,least=Math.max(LEAST,Math.min(1,READABLE/size))){
  for(let k=1;k>=least-1e-6;k-=STEP)if(fits(k))return k
  return 0
}

function shrink(part,crowded,narrow?){
  part.style.fontSize=''
  part.classList.remove('svBreak')
  if(!crowded(part))return
  const size=parseFloat(getComputedStyle(part).fontSize)
  // Relative to the parent, so a part keeps its share when the panel shrinks.
  const own=size/parseFloat(getComputedStyle(part.parentElement).fontSize)
  const found=share(k=>{
    part.style.fontSize=(own*k).toFixed(4)+'em'
    return !crowded(part)
  },size)
  if(found)return
  part.style.fontSize=''
  if(narrow)part.classList.add('svBreak')
}

export function fit(root){
  for(const part of root.querySelectorAll(WIDE))shrink(part,wide,true)
  for(const part of root.querySelectorAll(TALL))shrink(part,tall)
}
