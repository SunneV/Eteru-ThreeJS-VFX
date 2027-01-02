// Fold only for search. Keep punctuation so each catalog can tokenize its
// IDs and tags independently. Combining marks outside Latin (e.g. Thai
// vowels, Japanese voicing, Ukrainian ї) carry meaning and must survive.
export function foldSearch(value:unknown):string{
  const text=String(value??'').toLowerCase()
  if(!/[^\x00-\x7f]/.test(text))return text
  return text.normalize('NFKD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC')
    .replaceAll('ł','l').replaceAll('ı','i').replaceAll('ß','ss').replaceAll('œ','oe').replaceAll('æ','ae')
    .replaceAll('ø','o').replaceAll('đ','d').replaceAll('ё','е')
}
