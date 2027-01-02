// Index the names and the visible cues once. Filtering the gallery does
// not change the active take, the selector order or a running tour.
function fold(value){
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l')
}

export function matcher({id,group,name,latin},page){
  const words=[group,name,latin,page.label,page.focus?.label,
    ...page.motions.map(([label])=>label),...page.moments.map(([label])=>label)]
  const index=fold(words.join(' '))
  return query=>fold(query).trim().split(/\s+/).every(word=>
    /^#?\d+$/.test(word)?String(id).startsWith(word.replace('#','')):index.includes(word))
}

export function filterGallery(rows,links){
  const input=document.getElementById('find') as HTMLInputElement
  const count=document.getElementById('total')
  const cards=links.map(a=>a.closest('li'))
  const groups=document.querySelectorAll('#lineup article')
  function refresh(){
    let shown=0
    for(const [i,row] of rows.entries()){
      const match=row.matches(input.value)
      cards[i].hidden=!match
      if(match)shown++
    }
    for(const section of groups)(section as HTMLElement).hidden=!section.querySelector('li:not([hidden])')
    count.textContent=shown===rows.length?shown+' w 3D':shown?shown+' z '+rows.length:'Brak wyników'
  }
  input.oninput=refresh
  input.onkeydown=e=>{
    if(e.key==='Escape'){
      input.value=''
      refresh()
    }
    if(e.key==='Enter')links.find((_,i)=>!cards[i].hidden)?.click()
  }
  refresh()
}
