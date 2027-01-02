const format=value=>{
  if(value===undefined)return '—'
  if(Array.isArray(value))return value.length<=4&&value.every(n=>typeof n!=='object')?value.join(', ').slice(0,100):value.length+' items'
  if(value&&typeof value==='object')return String(value.as||value.label||value.name||value.render?.kind||'set').slice(0,100)
  return String(value).slice(0,100)
}

export function changeList(before,after){
  const rows=[]
  function compare(a,b,path){
    if(a===b||rows.length>=60)return
    if(a&&b&&typeof a==='object'&&typeof b==='object'){
      if(Array.isArray(a)&&Array.isArray(b)&&a.length<=4&&b.length<=4&&[...a,...b].every(v=>typeof v!=='object')){
        if(JSON.stringify(a)===JSON.stringify(b))return
      }else{
        const keys=new Set([...Object.keys(a),...Object.keys(b)])
        for(const key of keys){
          const field=Array.isArray(a)?(b[key]?.as??a[key]?.as??'#'+(+key+1)):key.replace(/([a-z])([A-Z])/g,'$1 $2')
          compare(a[key],b[key],path?path+' / '+field:field)
          if(rows.length>=60)break
        }
        return
      }
    }
    rows.push({field:path.slice(0,150),from:format(a),to:format(b)})
  }
  compare(before??{},after,'')
  return rows
}
