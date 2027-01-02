// Replace the sole JSON.parse argument in the linked module. A string of
// serialized JSON avoids both JavaScript object literal semantics and code
// interpolation for quotes, dollar signs or backticks in a custom setting.
export const placeholder='__ETERU_THREEJS_VFX_USER_PRESET_853AE3__'
export function renderModule(template,settings){
  const token=JSON.stringify(placeholder)
  const pos=template.indexOf(token)
  if(pos===-1||template.indexOf(token,pos+1)!==-1)throw Error('Invalid effect template')
  const json=JSON.stringify(settings)
  return template.slice(0,pos)+JSON.stringify(json)+template.slice(pos+token.length)
}
